from sqlalchemy import Column, Integer, String, JSON
from app.db.session import Base, engine

class InteractionModel(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    doctor_name = Column(String, index=True, nullable=True)
    hospital_name = Column(String, index=True, nullable=True)
    medicines_discussed = Column(JSON, default=list, nullable=True)
    doctor_feedback = Column(String, nullable=True)
    interaction_date = Column(String, nullable=True)
    samples_given = Column(JSON, default=list, nullable=True)
    follow_up_date = Column(String, nullable=True)
    summary = Column(String, nullable=False)

class FollowUpModel(Base):
    __tablename__ = "follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    doctor_name = Column(String, index=True, nullable=True)
    hospital_name = Column(String, index=True, nullable=True)
    follow_up_date = Column(String, nullable=True)
    purpose = Column(String, nullable=True)

# Create tables automatically at start if they do not exist
Base.metadata.create_all(bind=engine)
