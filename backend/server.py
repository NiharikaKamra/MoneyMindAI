"""
MoneyMind AI - FastAPI Backend
AI-powered personal finance coach with JWT auth, transactions, budgets, goals,
subscriptions, insights, and assistant chat (Claude Sonnet 4.5).
"""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import io
import csv
import logging
import secrets
import json
import asyncio
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal
from collections import defaultdict

import bcrypt
import jwt
import pandas as pd
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, UploadFile, File
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# ---------- Config ----------
JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

CATEGORIES = [
    "Food & Dining", "Groceries", "Transport", "Shopping", "Rent",
    "Utilities", "Healthcare", "Education", "Investments", "Insurance",
    "Entertainment", "Subscriptions", "Travel", "Family Expenses",
    "Income", "Miscellaneous"
]

# Simple rule-based categorizer (fallback when AI unavailable)
KEYWORD_MAP = {
    "Food & Dining": ["swiggy", "zomato", "restaurant", "cafe", "food", "dining", "domino", "pizza", "burger", "starbucks"],
    "Groceries": ["bigbasket", "blinkit", "zepto", "grofers", "dmart", "reliance fresh", "grocery", "supermarket"],
    "Transport": ["uber", "ola", "rapido", "metro", "petrol", "fuel", "fastag", "irctc", "indigo", "spicejet", "vistara"],
    "Shopping": ["amazon", "flipkart", "myntra", "ajio", "meesho", "nykaa", "shop"],
    "Rent": ["rent", "landlord", "lease"],
    "Utilities": ["electricity", "water", "gas", "broadband", "airtel", "jio", "vi ", "vodafone", "bsnl", "wifi", "internet"],
    "Healthcare": ["hospital", "clinic", "pharmacy", "apollo", "medplus", "1mg", "pharmeasy", "doctor", "medical"],
    "Education": ["udemy", "coursera", "edx", "byjus", "unacademy", "vedantu", "school", "college", "tuition", "book"],
    "Investments": ["zerodha", "groww", "upstox", "kuvera", "mutual fund", "sip", "stocks"],
    "Insurance": ["insurance", "lic", "hdfc life", "policybazaar", "premium"],
    "Entertainment": ["bookmyshow", "pvr", "inox", "movie", "concert", "game", "steam", "playstation"],
    "Subscriptions": ["netflix", "prime", "hotstar", "spotify", "youtube premium", "icloud", "dropbox", "notion", "figma", "github", "chatgpt", "claude", "subscription"],
    "Travel": ["makemytrip", "goibibo", "yatra", "airbnb", "booking.com", "hotel", "trivago", "oyo"],
    "Family Expenses": ["family", "parents", "children", "kids"],
}


# ---------- Mongo ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


# ---------- Helpers ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email,
               "exp": datetime.now(timezone.utc) + timedelta(minutes=60),
               "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id,
               "exp": datetime.now(timezone.utc) + timedelta(days=7),
               "type": "refresh"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def set_auth_cookies(response: Response, access: str, refresh: str):
    response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none", max_age=3600, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=True, samesite="none", max_age=604800, path="/")

def clear_auth_cookies(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")

def serialize_user(u: dict) -> dict:
    return {"id": str(u["_id"]), "email": u["email"], "name": u.get("name", ""),
            "currency": u.get("currency", "INR"),
            "monthly_income": u.get("monthly_income", 0),
            "created_at": u.get("created_at").isoformat() if isinstance(u.get("created_at"), datetime) else u.get("created_at")}

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        h = request.headers.get("Authorization", "")
        if h.startswith("Bearer "):
            token = h[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(401, "Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(401, "User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")


def rule_categorize(description: str) -> str:
    d = (description or "").lower()
    for cat, words in KEYWORD_MAP.items():
        for w in words:
            if w in d:
                return cat
    return "Miscellaneous"


async def ai_categorize_batch(items: List[dict]) -> List[str]:
    """Use Claude Sonnet 4.5 to categorize a batch of transactions. Falls back to rules."""
    if not EMERGENT_LLM_KEY:
        return [rule_categorize(i.get("description", "")) for i in items]
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(api_key=EMERGENT_LLM_KEY,
                       session_id=f"cat-{secrets.token_hex(4)}",
                       system_message=("You categorize Indian financial transactions. "
                                       f"Return ONLY a JSON array of category strings from this list: {CATEGORIES}. "
                                       "No extra text. Length of array must equal number of inputs."))
        chat.with_model("anthropic", "claude-sonnet-4-5-20250929")
        lines = "\n".join([f"{idx+1}. {i.get('description','')} | ₹{i.get('amount',0)} | {i.get('type','expense')}" for idx, i in enumerate(items)])
        resp = await chat.send_message(UserMessage(text=f"Categorize these transactions:\n{lines}\n\nReturn JSON array only."))
        txt = resp.strip()
        if txt.startswith("```"):
            txt = txt.strip("`").split("\n", 1)[1].rsplit("\n", 1)[0]
            if txt.startswith("json"):
                txt = txt[4:].strip()
        cats = json.loads(txt)
        cats = [c if c in CATEGORIES else rule_categorize(items[i].get("description", "")) for i, c in enumerate(cats)]
        if len(cats) != len(items):
            raise ValueError("length mismatch")
        return cats
    except Exception as e:
        logging.warning(f"AI categorize failed: {e}")
        return [rule_categorize(i.get("description", "")) for i in items]


async def ai_generate_insights(user_id: str, summary: dict) -> List[dict]:
    """Generate AI insights based on user's spending summary."""
    if not EMERGENT_LLM_KEY:
        return _fallback_insights(summary)
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(api_key=EMERGENT_LLM_KEY,
                       session_id=f"ins-{user_id}-{secrets.token_hex(3)}",
                       system_message=("You are a friendly Indian personal finance coach. "
                                       "Given the user's spending data, produce 4-6 short, specific insights. "
                                       "Use ₹ (INR), be encouraging but honest. "
                                       "Return ONLY a JSON array. Each item must have: "
                                       "{title: string, body: string, severity: 'positive'|'warning'|'neutral'}. "
                                       "Body should be 1-2 sentences. No markdown, no preamble."))
        chat.with_model("anthropic", "claude-sonnet-4-5-20250929")
        resp = await chat.send_message(UserMessage(text=f"User spending data:\n{json.dumps(summary, default=str)}"))
        txt = resp.strip()
        if txt.startswith("```"):
            txt = txt.strip("`")
            if txt.startswith("json"):
                txt = txt[4:]
            txt = txt.strip()
        return json.loads(txt)
    except Exception as e:
        logging.warning(f"AI insights failed: {e}")
        return _fallback_insights(summary)


def _fallback_insights(s: dict) -> List[dict]:
    out = []
    spend = s.get("total_spending", 0)
    income = s.get("total_income", 0)
    if income > 0:
        rate = max(0, (income - spend) / income * 100)
        out.append({"title": "Savings Rate",
                    "body": f"Your savings rate this month is {rate:.0f}%. {'Excellent — keep it up!' if rate > 20 else 'Aim for at least 20% to build wealth.'}",
                    "severity": "positive" if rate > 20 else "warning"})
    top = s.get("top_categories", [])
    if top:
        t = top[0]
        out.append({"title": f"Top Spend: {t['category']}",
                    "body": f"You spent ₹{t['amount']:.0f} on {t['category']}, which is your biggest category this month.",
                    "severity": "neutral"})
    if s.get("subscription_count", 0) >= 3:
        out.append({"title": "Subscription Stack",
                    "body": f"You have {s['subscription_count']} active subscriptions. Review them to find ones you no longer use.",
                    "severity": "warning"})
    return out or [{"title": "Welcome to MoneyMind",
                    "body": "Add a few transactions to unlock personalized AI insights.",
                    "severity": "neutral"}]


async def ai_chat_reply(user_id: str, history: List[dict], summary: dict) -> str:
    if not EMERGENT_LLM_KEY:
        return "AI assistant is unavailable right now. Please try again later."
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        sys_msg = ("You are MoneyMind, a warm and concise Indian personal finance coach. "
                   "Use ₹ for amounts. Use the user's data to give specific, actionable advice. "
                   "Keep replies under 120 words. End with a clear next step when helpful. "
                   "Include this educational disclaimer ONLY when discussing taxes: "
                   "'This is educational only, not professional tax advice.'\n\n"
                   f"User financial context:\n{json.dumps(summary, default=str)}")
        chat = LlmChat(api_key=EMERGENT_LLM_KEY,
                       session_id=f"chat-{user_id}",
                       system_message=sys_msg)
        chat.with_model("anthropic", "claude-sonnet-4-5-20250929")
        last = history[-1]["content"] if history else "Hello"
        resp = await chat.send_message(UserMessage(text=last))
        return resp.strip()
    except Exception as e:
        logging.warning(f"AI chat failed: {e}")
        return "Sorry, I had trouble responding. Please try again in a moment."


# ---------- Pydantic Models ----------
class RegisterReq(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1, max_length=80)
    monthly_income: Optional[float] = 0

class LoginReq(BaseModel):
    email: EmailStr
    password: str

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    monthly_income: Optional[float] = None

class TransactionIn(BaseModel):
    date: str
    description: str
    amount: float
    type: Literal["expense", "income"] = "expense"
    category: Optional[str] = None
    notes: Optional[str] = ""

class TransactionUpdate(BaseModel):
    description: Optional[str] = None
    amount: Optional[float] = None
    type: Optional[Literal["expense", "income"]] = None
    category: Optional[str] = None
    date: Optional[str] = None
    notes: Optional[str] = None

class BudgetIn(BaseModel):
    category: str
    limit: float
    period: Literal["monthly"] = "monthly"

class GoalIn(BaseModel):
    name: str
    target_amount: float
    current_amount: float = 0
    target_date: str
    icon: Optional[str] = "target"

class GoalUpdate(BaseModel):
    name: Optional[str] = None
    target_amount: Optional[float] = None
    current_amount: Optional[float] = None
    target_date: Optional[str] = None

class ChatMsg(BaseModel):
    content: str


# ---------- App ----------
app = FastAPI(title="MoneyMind AI")
api = APIRouter(prefix="/api")


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.transactions.create_index([("user_id", 1), ("date", -1)])
    await db.budgets.create_index([("user_id", 1), ("category", 1)], unique=True)
    await db.goals.create_index([("user_id", 1)])
    await db.chat_messages.create_index([("user_id", 1), ("created_at", 1)])
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@moneymind.ai")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@12345")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email, "password_hash": hash_password(admin_password),
            "name": "Demo Admin", "role": "admin", "currency": "INR",
            "monthly_income": 80000, "created_at": datetime.now(timezone.utc)
        })
        logging.info(f"Seeded admin user: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"_id": existing["_id"]},
                                  {"$set": {"password_hash": hash_password(admin_password)}})


# ---------- Auth ----------
@api.post("/auth/register")
async def register(body: RegisterReq, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "Email already registered")
    doc = {"email": email, "password_hash": hash_password(body.password),
           "name": body.name, "role": "user", "currency": "INR",
           "monthly_income": body.monthly_income or 0,
           "created_at": datetime.now(timezone.utc)}
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    access = create_access_token(str(res.inserted_id), email)
    refresh = create_refresh_token(str(res.inserted_id))
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(doc), "access_token": access}


@api.post("/auth/login")
async def login(body: LoginReq, response: Response):
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    access = create_access_token(str(user["_id"]), email)
    refresh = create_refresh_token(str(user["_id"]))
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(user), "access_token": access}


@api.post("/auth/logout")
async def logout(response: Response):
    clear_auth_cookies(response)
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"user": serialize_user(user)}


@api.patch("/auth/profile")
async def update_profile(body: ProfileUpdate, user: dict = Depends(get_current_user)):
    upd = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    if upd:
        await db.users.update_one({"_id": user["_id"]}, {"$set": upd})
    user = await db.users.find_one({"_id": user["_id"]})
    return {"user": serialize_user(user)}


# ---------- Transactions ----------
def serialize_tx(t: dict) -> dict:
    return {"id": str(t["_id"]), "date": t["date"], "description": t["description"],
            "amount": float(t["amount"]), "type": t["type"], "category": t["category"],
            "notes": t.get("notes", ""), "source": t.get("source", "manual")}


@api.post("/transactions")
async def create_transaction(body: TransactionIn, user: dict = Depends(get_current_user)):
    cat = body.category
    if not cat:
        cats = await ai_categorize_batch([{"description": body.description, "amount": body.amount, "type": body.type}])
        cat = cats[0]
    if body.type == "income":
        cat = "Income"
    doc = {"user_id": user["_id"], "date": body.date, "description": body.description,
           "amount": body.amount, "type": body.type, "category": cat,
           "notes": body.notes or "", "source": "manual",
           "created_at": datetime.now(timezone.utc)}
    res = await db.transactions.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_tx(doc)


@api.get("/transactions")
async def list_transactions(user: dict = Depends(get_current_user),
                            limit: int = 200, category: Optional[str] = None,
                            search: Optional[str] = None):
    q = {"user_id": user["_id"]}
    if category:
        q["category"] = category
    if search:
        q["description"] = {"$regex": search, "$options": "i"}
    cur = db.transactions.find(q).sort("date", -1).limit(limit)
    return [serialize_tx(t) async for t in cur]


@api.patch("/transactions/{tx_id}")
async def update_transaction(tx_id: str, body: TransactionUpdate, user: dict = Depends(get_current_user)):
    upd = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    res = await db.transactions.update_one(
        {"_id": ObjectId(tx_id), "user_id": user["_id"]}, {"$set": upd})
    if res.matched_count == 0:
        raise HTTPException(404, "Not found")
    t = await db.transactions.find_one({"_id": ObjectId(tx_id)})
    return serialize_tx(t)


@api.delete("/transactions/{tx_id}")
async def delete_transaction(tx_id: str, user: dict = Depends(get_current_user)):
    res = await db.transactions.delete_one({"_id": ObjectId(tx_id), "user_id": user["_id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


@api.post("/transactions/import-csv")
async def import_csv(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    raw = (await file.read()).decode("utf-8", errors="ignore")
    reader = csv.DictReader(io.StringIO(raw))
    items = []
    for row in reader:
        row_lower = {k.strip().lower(): (v.strip() if isinstance(v, str) else v) for k, v in row.items() if k}
        date = row_lower.get("date") or row_lower.get("transaction date") or row_lower.get("txn date") or datetime.now().strftime("%Y-%m-%d")
        desc = row_lower.get("description") or row_lower.get("narration") or row_lower.get("details") or row_lower.get("particulars") or ""
        amt_raw = row_lower.get("amount") or row_lower.get("debit") or row_lower.get("credit") or "0"
        try:
            amt = float(str(amt_raw).replace(",", "").replace("₹", "").replace("$", "").strip() or 0)
        except Exception:
            amt = 0
        ttype = "income" if (row_lower.get("type", "").lower() in ("credit", "income") or row_lower.get("credit")) else "expense"
        if amt == 0 or not desc:
            continue
        items.append({"date": date, "description": desc, "amount": abs(amt), "type": ttype})
    if not items:
        raise HTTPException(400, "No valid rows found in CSV")
    cats = await ai_categorize_batch(items)
    docs = []
    for it, c in zip(items, cats):
        docs.append({"user_id": user["_id"], **it,
                     "category": "Income" if it["type"] == "income" else c,
                     "notes": "", "source": "csv",
                     "created_at": datetime.now(timezone.utc)})
    await db.transactions.insert_many(docs)
    return {"imported": len(docs)}


# ---------- Analytics ----------
def _month_key(date_str: str) -> str:
    try:
        return date_str[:7]
    except Exception:
        return ""


@api.get("/analytics/summary")
async def analytics_summary(user: dict = Depends(get_current_user), month: Optional[str] = None):
    now = datetime.now(timezone.utc)
    m = month or now.strftime("%Y-%m")
    prev_dt = datetime.strptime(m + "-01", "%Y-%m-%d") - timedelta(days=1)
    prev_m = prev_dt.strftime("%Y-%m")
    txs = await db.transactions.find({"user_id": user["_id"]}).to_list(5000)

    cur_exp = sum(t["amount"] for t in txs if t["type"] == "expense" and _month_key(t["date"]) == m)
    cur_inc = sum(t["amount"] for t in txs if t["type"] == "income" and _month_key(t["date"]) == m)
    prev_exp = sum(t["amount"] for t in txs if t["type"] == "expense" and _month_key(t["date"]) == prev_m)

    by_cat = defaultdict(float)
    for t in txs:
        if t["type"] == "expense" and _month_key(t["date"]) == m:
            by_cat[t["category"]] += t["amount"]
    top = sorted([{"category": c, "amount": a} for c, a in by_cat.items()],
                 key=lambda x: -x["amount"])[:5]

    # 6-month trend
    months = []
    base = datetime.strptime(m + "-01", "%Y-%m-%d")
    for i in range(5, -1, -1):
        d = base - timedelta(days=30 * i)
        mk = d.strftime("%Y-%m")
        months.append({"month": mk,
                       "expense": sum(t["amount"] for t in txs if t["type"] == "expense" and _month_key(t["date"]) == mk),
                       "income": sum(t["amount"] for t in txs if t["type"] == "income" and _month_key(t["date"]) == mk)})

    savings_rate = ((cur_inc - cur_exp) / cur_inc * 100) if cur_inc > 0 else 0
    delta_exp = ((cur_exp - prev_exp) / prev_exp * 100) if prev_exp > 0 else 0
    balance = sum(t["amount"] for t in txs if t["type"] == "income") - sum(t["amount"] for t in txs if t["type"] == "expense")

    return {
        "month": m,
        "balance": balance,
        "monthly_spending": cur_exp,
        "monthly_income": cur_inc,
        "monthly_savings": max(0, cur_inc - cur_exp),
        "savings_rate": round(savings_rate, 1),
        "spending_change_pct": round(delta_exp, 1),
        "top_categories": top,
        "category_breakdown": [{"category": c, "amount": a} for c, a in by_cat.items()],
        "trend": months,
    }


# ---------- Budgets ----------
def serialize_budget(b: dict, spent: float = 0) -> dict:
    return {"id": str(b["_id"]), "category": b["category"], "limit": float(b["limit"]),
            "period": b.get("period", "monthly"), "spent": spent}


@api.get("/budgets")
async def list_budgets(user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).strftime("%Y-%m")
    txs = await db.transactions.find({"user_id": user["_id"], "type": "expense"}).to_list(5000)
    cur_spend = defaultdict(float)
    for t in txs:
        if _month_key(t["date"]) == now:
            cur_spend[t["category"]] += t["amount"]
    out = []
    async for b in db.budgets.find({"user_id": user["_id"]}):
        out.append(serialize_budget(b, cur_spend.get(b["category"], 0)))
    return out


@api.post("/budgets")
async def create_budget(body: BudgetIn, user: dict = Depends(get_current_user)):
    doc = {"user_id": user["_id"], "category": body.category,
           "limit": body.limit, "period": body.period,
           "created_at": datetime.now(timezone.utc)}
    try:
        res = await db.budgets.insert_one(doc)
    except Exception:
        await db.budgets.update_one({"user_id": user["_id"], "category": body.category},
                                    {"$set": {"limit": body.limit, "period": body.period}})
        b = await db.budgets.find_one({"user_id": user["_id"], "category": body.category})
        return serialize_budget(b)
    doc["_id"] = res.inserted_id
    return serialize_budget(doc)


@api.delete("/budgets/{bid}")
async def delete_budget(bid: str, user: dict = Depends(get_current_user)):
    res = await db.budgets.delete_one({"_id": ObjectId(bid), "user_id": user["_id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


@api.post("/budgets/auto-generate")
async def auto_generate_budget(user: dict = Depends(get_current_user)):
    """Generate budgets based on average historical spending across categories."""
    txs = await db.transactions.find({"user_id": user["_id"], "type": "expense"}).to_list(5000)
    if not txs:
        income = user.get("monthly_income", 50000) or 50000
        defaults = {"Food & Dining": 0.15, "Groceries": 0.10, "Transport": 0.08,
                    "Shopping": 0.08, "Rent": 0.25, "Utilities": 0.05,
                    "Entertainment": 0.05, "Subscriptions": 0.03, "Healthcare": 0.05}
        suggestions = [{"category": c, "limit": round(income * pct)} for c, pct in defaults.items()]
    else:
        months = set(_month_key(t["date"]) for t in txs if t["date"])
        n = max(1, len(months))
        sums = defaultdict(float)
        for t in txs:
            sums[t["category"]] += t["amount"]
        suggestions = [{"category": c, "limit": round(s / n * 1.1)} for c, s in sums.items() if s > 0]
    for s in suggestions:
        await db.budgets.update_one({"user_id": user["_id"], "category": s["category"]},
                                    {"$set": {"limit": s["limit"], "period": "monthly",
                                              "user_id": user["_id"], "category": s["category"]}},
                                    upsert=True)
    return {"created": len(suggestions)}


# ---------- Goals ----------
def serialize_goal(g: dict) -> dict:
    return {"id": str(g["_id"]), "name": g["name"], "target_amount": float(g["target_amount"]),
            "current_amount": float(g.get("current_amount", 0)), "target_date": g["target_date"],
            "icon": g.get("icon", "target")}


@api.get("/goals")
async def list_goals(user: dict = Depends(get_current_user)):
    return [serialize_goal(g) async for g in db.goals.find({"user_id": user["_id"]})]


@api.post("/goals")
async def create_goal(body: GoalIn, user: dict = Depends(get_current_user)):
    doc = {"user_id": user["_id"], **body.model_dump(),
           "created_at": datetime.now(timezone.utc)}
    res = await db.goals.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_goal(doc)


@api.patch("/goals/{gid}")
async def update_goal(gid: str, body: GoalUpdate, user: dict = Depends(get_current_user)):
    upd = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    res = await db.goals.update_one({"_id": ObjectId(gid), "user_id": user["_id"]}, {"$set": upd})
    if res.matched_count == 0:
        raise HTTPException(404, "Not found")
    g = await db.goals.find_one({"_id": ObjectId(gid)})
    return serialize_goal(g)


@api.delete("/goals/{gid}")
async def delete_goal(gid: str, user: dict = Depends(get_current_user)):
    res = await db.goals.delete_one({"_id": ObjectId(gid), "user_id": user["_id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- Subscriptions detection ----------
@api.get("/subscriptions")
async def list_subscriptions(user: dict = Depends(get_current_user)):
    txs = await db.transactions.find({"user_id": user["_id"], "type": "expense"}).to_list(5000)
    by_key = defaultdict(list)
    for t in txs:
        key = (t["description"] or "").lower().strip()[:30]
        by_key[key].append(t)
    subs = []
    for key, group in by_key.items():
        if len(group) >= 2:
            months = set(_month_key(t["date"]) for t in group)
            if len(months) >= 2:
                avg = sum(t["amount"] for t in group) / len(group)
                last = max(group, key=lambda x: x["date"])
                subs.append({"name": last["description"], "monthly_cost": round(avg, 2),
                             "annual_cost": round(avg * 12, 2), "category": last["category"],
                             "occurrences": len(group), "last_date": last["date"]})
    subs.sort(key=lambda x: -x["monthly_cost"])
    return subs


# ---------- Financial Health Score ----------
@api.get("/health-score")
async def health_score(user: dict = Depends(get_current_user)):
    txs = await db.transactions.find({"user_id": user["_id"]}).to_list(5000)
    if not txs:
        return {"score": 50, "breakdown": [], "tips": ["Add transactions to get your real score."]}

    months = sorted(set(_month_key(t["date"]) for t in txs if t["date"]))
    monthly = {m: {"income": 0, "expense": 0} for m in months}
    for t in txs:
        mk = _month_key(t["date"])
        if mk in monthly:
            monthly[mk][t["type"]] += t["amount"]

    rates = [(m["income"] - m["expense"]) / m["income"] for m in monthly.values() if m["income"] > 0]
    savings_score = max(0, min(100, (sum(rates) / len(rates) * 200) if rates else 0))

    budgets = await db.budgets.find({"user_id": user["_id"]}).to_list(100)
    over = 0
    for b in budgets:
        spent = sum(t["amount"] for t in txs if t["category"] == b["category"]
                    and t["type"] == "expense" and _month_key(t["date"]) == months[-1])
        if spent > b["limit"]:
            over += 1
    budget_score = 100 if not budgets else max(0, 100 - (over / len(budgets) * 100))

    goal_count = await db.goals.count_documents({"user_id": user["_id"]})
    goals_score = min(100, goal_count * 25)

    consistency = min(100, len(months) * 20)
    total = round(savings_score * 0.4 + budget_score * 0.25 + goals_score * 0.15 + consistency * 0.20)

    tips = []
    if savings_score < 50:
        tips.append("Increase your savings rate to at least 20%.")
    if budgets and over > 0:
        tips.append(f"You exceeded {over} budget(s) this month.")
    if goal_count == 0:
        tips.append("Set a financial goal (Emergency Fund, Vacation, etc.).")
    if not tips:
        tips.append("You're on track — keep up the consistency!")

    return {"score": total,
            "breakdown": [
                {"label": "Savings", "score": round(savings_score)},
                {"label": "Budget Adherence", "score": round(budget_score)},
                {"label": "Goals", "score": round(goals_score)},
                {"label": "Consistency", "score": round(consistency)}],
            "tips": tips}


# ---------- AI Insights ----------
@api.get("/insights")
async def get_insights(user: dict = Depends(get_current_user)):
    summary = await analytics_summary(user)
    subs = await list_subscriptions(user)
    summary["subscription_count"] = len(subs)
    insights = await ai_generate_insights(str(user["_id"]), summary)
    return {"insights": insights, "generated_at": datetime.now(timezone.utc).isoformat()}


# ---------- AI Chat Assistant ----------
@api.get("/chat/history")
async def chat_history(user: dict = Depends(get_current_user)):
    msgs = await db.chat_messages.find({"user_id": user["_id"]}).sort("created_at", 1).to_list(200)
    return [{"role": m["role"], "content": m["content"],
             "created_at": m["created_at"].isoformat() if isinstance(m.get("created_at"), datetime) else m.get("created_at")}
            for m in msgs]


@api.post("/chat/send")
async def chat_send(body: ChatMsg, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    await db.chat_messages.insert_one({"user_id": user["_id"], "role": "user",
                                       "content": body.content, "created_at": now})
    history = await db.chat_messages.find({"user_id": user["_id"]}).sort("created_at", 1).to_list(20)
    history_clean = [{"role": h["role"], "content": h["content"]} for h in history]
    summary = await analytics_summary(user)
    reply = await ai_chat_reply(str(user["_id"]), history_clean, summary)
    await db.chat_messages.insert_one({"user_id": user["_id"], "role": "assistant",
                                       "content": reply, "created_at": datetime.now(timezone.utc)})
    return {"reply": reply}


@api.delete("/chat/history")
async def chat_clear(user: dict = Depends(get_current_user)):
    await db.chat_messages.delete_many({"user_id": user["_id"]})
    return {"ok": True}


# ---------- Demo data seeding (for new users) ----------
@api.post("/demo/seed")
async def seed_demo(user: dict = Depends(get_current_user)):
    """Populate sample transactions for the current user (for demo purposes)."""
    existing = await db.transactions.count_documents({"user_id": user["_id"]})
    if existing > 0:
        return {"ok": False, "message": "Transactions already exist"}
    now = datetime.now()
    samples = [
        ("Swiggy Order", 420, "expense", 2),
        ("Uber Ride", 180, "expense", 3),
        ("Salary Credit", 80000, "income", 5),
        ("Netflix", 649, "expense", 7),
        ("Spotify", 119, "expense", 9),
        ("BigBasket", 2340, "expense", 10),
        ("Amazon Shopping", 1899, "expense", 12),
        ("Zomato", 530, "expense", 14),
        ("Electricity Bill", 1820, "expense", 15),
        ("Petrol", 1500, "expense", 17),
        ("Apollo Pharmacy", 780, "expense", 19),
        ("Movie at PVR", 600, "expense", 21),
        ("Rent", 18000, "expense", 24),
        ("Mutual Fund SIP", 5000, "expense", 25),
        ("Swiggy Order", 380, "expense", 27),
    ]
    docs = []
    for desc, amt, t, days_ago in samples:
        d = (now - timedelta(days=days_ago)).strftime("%Y-%m-%d")
        cat = "Income" if t == "income" else rule_categorize(desc)
        docs.append({"user_id": user["_id"], "date": d, "description": desc,
                     "amount": amt, "type": t, "category": cat,
                     "notes": "", "source": "demo",
                     "created_at": datetime.now(timezone.utc)})
    # Previous month sample too
    last_month = now - timedelta(days=35)
    docs.append({"user_id": user["_id"], "date": last_month.strftime("%Y-%m-%d"),
                 "description": "Salary Credit", "amount": 80000, "type": "income",
                 "category": "Income", "notes": "", "source": "demo",
                 "created_at": datetime.now(timezone.utc)})
    docs.append({"user_id": user["_id"], "date": last_month.strftime("%Y-%m-%d"),
                 "description": "Rent", "amount": 18000, "type": "expense",
                 "category": "Rent", "notes": "", "source": "demo",
                 "created_at": datetime.now(timezone.utc)})
    await db.transactions.insert_many(docs)
    return {"ok": True, "inserted": len(docs)}


# ---------- Mount ----------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')

@app.on_event("shutdown")
async def shutdown():
    client.close()
