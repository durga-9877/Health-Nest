from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.orm import sessionmaker, declarative_base
from pydantic import BaseModel

# ---------------- DATABASE CONFIG ----------------
MYSQL_USER = "root"
MYSQL_PASSWORD = "ananth2004"
MYSQL_HOST = "localhost"
MYSQL_PORT = 3306
MYSQL_DB = "health_nest_db"

DATABASE_URL = (
    f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}"
    f"@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DB}"
)

engine = create_engine(DATABASE_URL, echo=True)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

# ---------------- MODELS ----------------
class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    email = Column(String(100), unique=True)
    password = Column(String(100))


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_name = Column(String(100))
    patient_email = Column(String(100))
    age = Column(Integer)
    problem = Column(String(255))
    date = Column(String(50))
    status = Column(String(20), default="Pending")


# ---------------- APP ----------------
app = FastAPI()

# STATIC & TEMPLATES
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    print("✅ Database & tables ready")


# ---------------- HOME ----------------
@app.get("/")
def home(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


# ---------------- DOCTOR LOGIN ----------------
class DoctorLoginSchema(BaseModel):
    email: str
    password: str


@app.post("/api/doctor/login")
def doctor_login(data: DoctorLoginSchema):
    if data.email == "doctor@hospital.com" and data.password == "doctor123":
        return {
            "success": True,
            "doctor": {
                "id": 1,
                "name": "Demo Doctor",
                "email": data.email
            }
        }

    return {"success": False, "message": "Invalid doctor credentials"}


# ---------------- PATIENT REGISTER ----------------
class PatientRegisterSchema(BaseModel):
    name: str
    email: str
    password: str


@app.post("/api/patient/register")
def patient_register(data: PatientRegisterSchema):
    db = SessionLocal()

    existing = db.query(Patient).filter(Patient.email == data.email).first()
    if existing:
        db.close()
        return {"success": False, "message": "Email already registered"}

    patient = Patient(
        name=data.name,
        email=data.email,
        password=data.password
    )

    db.add(patient)
    db.commit()
    db.close()

    return {"success": True, "message": "Registration successful"}


# ---------------- PATIENT LOGIN ----------------
class PatientLoginSchema(BaseModel):
    email: str
    password: str


@app.post("/api/patient/login")
def patient_login(data: PatientLoginSchema):
    db = SessionLocal()

    patient = db.query(Patient).filter(
        Patient.email == data.email,
        Patient.password == data.password
    ).first()

    db.close()

    if not patient:
        return {"success": False, "message": "Invalid credentials"}

    return {
        "success": True,
        "patient": {
            "name": patient.name,
            "email": patient.email
        }
    }


# ---------------- CREATE APPOINTMENT (PATIENT) ----------------
class AppointmentCreateSchema(BaseModel):
    patient_name: str
    patient_email: str
    age: int
    problem: str
    date: str


@app.post("/api/appointments")
def create_appointment(data: AppointmentCreateSchema):
    db = SessionLocal()

    appt = Appointment(
        patient_name=data.patient_name,
        patient_email=data.patient_email,
        age=data.age,
        problem=data.problem,
        date=data.date,
        status="Pending"
    )

    db.add(appt)
    db.commit()
    db.close()

    return {"success": True, "message": "Appointment booked"}


# ---------------- GET APPOINTMENTS (DOCTOR) ----------------
@app.get("/api/doctor/appointments")
def get_doctor_appointments():
    db = SessionLocal()

    appointments = db.query(Appointment).order_by(
        Appointment.id.desc()
    ).all()

    db.close()

    return {
        "success": True,
        "appointments": [
            {
                "id": a.id,
                "patient_name": a.patient_name,
                "age": a.age,
                "problem": a.problem,
                "date": a.date,
                "status": a.status
            }
            for a in appointments
        ]
    }


# ---------------- UPDATE APPOINTMENT STATUS ----------------
class StatusUpdateSchema(BaseModel):
    appointment_id: int
    status: str


@app.post("/api/doctor/appointments/status")
def update_appointment_status(data: StatusUpdateSchema):
    db = SessionLocal()

    appt = db.query(Appointment).filter(
        Appointment.id == data.appointment_id
    ).first()

    if not appt:
        db.close()
        return {"success": False, "message": "Appointment not found"}

    appt.status = data.status
    db.commit()
    db.close()

    return {"success": True, "message": f"Appointment {data.status}"}


# ---------------- PATIENT APPOINTMENTS ----------------
@app.get("/api/patient/appointments/{email}")
def patient_appointments(email: str):
    db = SessionLocal()

    appts = db.query(Appointment).filter(
        Appointment.patient_email == email
    ).all()

    db.close()

    return {
        "success": True,
        "appointments": [
            {
                "id": a.id,
                "problem": a.problem,
                "date": a.date,
                "status": a.status
            }
            for a in appts
        ]
    }
