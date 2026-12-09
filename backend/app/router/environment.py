from fastapi import APIRouter, Depends,HTTPException
from sqlalchemy.orm import Session

from app.schemas.environment import EnvironmentCreate, EnvironmentResponse, EnvironmentUpdate

from app.models.environment import Environment

from app.database import get_db

router = APIRouter(
    prefix="/api/v1/environments",
    tags=["Environment Request"]
)

@router.post("/", response_model=EnvironmentResponse)
def create_environment(
    payload:EnvironmentCreate,
    db: Session = Depends(get_db)):

    environment = Environment(
        name = payload.name,
        variables = payload.variables
    )

    db.add(environment)
    db.commit()

    db.refresh(environment)

    return environment

@router.put("/{environment_id}", response_model=EnvironmentResponse)
def update_environment(environment_id:int, payload:EnvironmentUpdate, db: Session = Depends(get_db)):
    
    environment = db.query(Environment).filter(
        Environment.id == environment_id
    ).first()

    if not environment:
        raise HTTPException(
             status_code=404,
            detail="Environment not found"
        )

    update_data = payload.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(environment, key,value)

    db.commit()
    db.refresh(environment)

    return environment



@router.get("/", response_model=list[EnvironmentResponse])
def get_all_environments(db:Session = Depends(get_db)):
    environments = db.query(Environment).order_by(
          Environment.id.desc()
    ).all()

    return environments

@router.get("/{environment_id}",response_model= EnvironmentResponse)
def get_environment(environment_id:int, db: Session = Depends(get_db)):
    
    environment = db.query(Environment).filter(
        Environment.id == environment_id
    ).first()

    if not environment:
        raise HTTPException(
             status_code=404,
            detail="Environment not found"
        )

    return environment

@router.delete("/{environment_id}")
def delete_environment(environment_id:int, db: Session = Depends(get_db)):

    environment = db.query(Environment).filter(
        Environment.id == environment_id
    ).first()

    if not environment:
        raise HTTPException(
             status_code=404,
            detail="Environment not found"
        )
    
    db.delete(environment)
    db.commit()

    return {"message": "Environment deleted successfully"}