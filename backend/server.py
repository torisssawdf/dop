from fastapi import FastAPI, APIRouter, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import json
import asyncio
import io
import csv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# WebSocket connections manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()

# Models
class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    theme: str = "dark"
    background_colors: List[str] = ["#3b0764", "#701a75", "#4c1d95"]
    primary_color: str = "#d946ef"
    secondary_color: str = "#a855f7"
    accent_color: str = "#ec4899"
    title_gradient: List[str] = ["#d946ef", "#ec4899"]
    snowflakes_enabled: bool = True
    snowflakes_count: int = 50
    snowflakes_speed: float = 1.0
    snowflakes_size: float = 1.0
    snowflakes_opacity: float = 0.8
    snowflakes_colors: List[str] = ["#ffffff", "#d946ef", "#a855f7"]
    obs_mode: bool = False
    roulette_sound_url: Optional[str] = None
    winner_response_time: int = 20
    cooldown_hours: int = 24
    font_family: str = "Fredoka"
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Winner(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    display_name: str
    entry_mode: str
    responded: bool = False
    response_time: Optional[float] = None
    won_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    cooldown_until: str = Field(default_factory=lambda: (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat())

class Participant(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    display_name: str
    is_vip: bool = False
    is_mod: bool = False
    is_sub: bool = False
    joined_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class GiveawaySettings(BaseModel):
    entry_mode: str = "any"  # any, plus, join, keyword
    keyword: Optional[str] = None
    timer_seconds: int = 300
    forbidden_words: List[str] = []

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    display_name: str
    message: str
    is_vip: bool = False
    is_mod: bool = False
    is_sub: bool = False
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    is_forbidden: bool = False

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Twitch Giveaway API"}

# Settings endpoints
@api_router.get("/settings", response_model=Settings)
async def get_settings():
    settings = await db.settings.find_one({}, {"_id": 0})
    if not settings:
        default_settings = Settings()
        await db.settings.insert_one(default_settings.model_dump())
        return default_settings
    return Settings(**settings)

@api_router.put("/settings", response_model=Settings)
async def update_settings(settings: Settings):
    settings.updated_at = datetime.now(timezone.utc).isoformat()
    await db.settings.replace_one({}, settings.model_dump(), upsert=True)
    await manager.broadcast({"type": "settings_updated", "data": settings.model_dump()})
    return settings

# Participants endpoints
@api_router.get("/participants", response_model=List[Participant])
async def get_participants():
    participants = await db.participants.find({}, {"_id": 0}).to_list(1000)
    return [Participant(**p) for p in participants]

@api_router.post("/participants")
async def add_participant(participant: Participant):
    # Check if user is on cooldown
    winner = await db.winners.find_one({"username": participant.username}, {"_id": 0})
    if winner:
        cooldown_until = datetime.fromisoformat(winner["cooldown_until"])
        if datetime.now(timezone.utc) < cooldown_until:
            return {"error": "User is on cooldown"}
    
    # Check if already a participant
    existing = await db.participants.find_one({"username": participant.username})
    if existing:
        return Participant(**{k: v for k, v in existing.items() if k != "_id"})
    
    await db.participants.insert_one(participant.model_dump())
    await manager.broadcast({"type": "participant_added", "data": participant.model_dump()})
    return participant

@api_router.delete("/participants")
async def clear_participants():
    await db.participants.delete_many({})
    await manager.broadcast({"type": "participants_cleared"})
    return {"message": "Participants cleared"}

@api_router.delete("/participants/{username}")
async def remove_participant(username: str):
    await db.participants.delete_one({"username": username})
    await manager.broadcast({"type": "participant_removed", "data": {"username": username}})
    return {"message": "Participant removed"}

# Winners endpoints
@api_router.get("/winners", response_model=List[Winner])
async def get_winners():
    winners = await db.winners.find({}, {"_id": 0}).sort("won_at", -1).to_list(100)
    return [Winner(**w) for w in winners]

@api_router.post("/winners", response_model=Winner)
async def add_winner(winner: Winner):
    # Get settings for cooldown
    settings = await db.settings.find_one({}, {"_id": 0})
    cooldown_hours = settings.get("cooldown_hours", 24) if settings else 24
    
    winner.cooldown_until = (datetime.now(timezone.utc) + timedelta(hours=cooldown_hours)).isoformat()
    await db.winners.insert_one(winner.model_dump())
    
    # Remove from participants
    await db.participants.delete_one({"username": winner.username})
    
    await manager.broadcast({"type": "winner_selected", "data": winner.model_dump()})
    return winner

@api_router.put("/winners/{winner_id}/respond")
async def winner_responded(winner_id: str, response_time: float):
    await db.winners.update_one(
        {"id": winner_id},
        {"$set": {"responded": True, "response_time": response_time}}
    )
    winner = await db.winners.find_one({"id": winner_id}, {"_id": 0})
    await manager.broadcast({"type": "winner_responded", "data": winner})
    return winner

@api_router.get("/winners/export")
async def export_winners():
    winners = await db.winners.find({}, {"_id": 0}).sort("won_at", -1).to_list(1000)
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Username", "Display Name", "Entry Mode", "Responded", "Response Time", "Won At"])
    
    for w in winners:
        writer.writerow([
            w.get("username", ""),
            w.get("display_name", ""),
            w.get("entry_mode", ""),
            w.get("responded", False),
            w.get("response_time", "N/A"),
            w.get("won_at", "")
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=winners.csv"}
    )

# Cooldown check
@api_router.get("/cooldown/{username}")
async def check_cooldown(username: str):
    winner = await db.winners.find_one({"username": username}, {"_id": 0})
    if not winner:
        return {"on_cooldown": False}
    
    cooldown_until = datetime.fromisoformat(winner["cooldown_until"])
    if datetime.now(timezone.utc) < cooldown_until:
        return {"on_cooldown": True, "until": winner["cooldown_until"]}
    return {"on_cooldown": False}

# Pick random winner
@api_router.post("/pick-winner")
async def pick_winner(entry_mode: str = "any"):
    participants = await db.participants.find({}, {"_id": 0}).to_list(1000)
    
    if not participants:
        return {"error": "No participants"}
    
    # Filter out users on cooldown
    eligible = []
    for p in participants:
        cooldown = await check_cooldown(p["username"])
        if not cooldown.get("on_cooldown"):
            eligible.append(p)
    
    if not eligible:
        return {"error": "No eligible participants"}
    
    import random
    winner_data = random.choice(eligible)
    
    winner = Winner(
        username=winner_data["username"],
        display_name=winner_data["display_name"],
        entry_mode=entry_mode
    )
    
    return await add_winner(winner)

# WebSocket endpoint
@api_router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_json()
            
            if data.get("type") == "chat_message":
                # Broadcast chat message
                await manager.broadcast({"type": "chat_message", "data": data.get("data")})
            
            elif data.get("type") == "participant_join":
                # Add participant
                p_data = data.get("data", {})
                participant = Participant(**p_data)
                await add_participant(participant)
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
