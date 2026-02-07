from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from uuid import UUID


class UsageLogBase(BaseModel):
    """
    Base schema for API usage logging, containing core metrics for every request.
    """
    endpoint: str = Field(..., description="The API endpoint path accessed", example="/v1/data")
    method: str = Field(..., description="HTTP method used", example="GET")
    status_code: int = Field(..., description="HTTP response status code", example=200)
    response_time_ms: int = Field(..., description="Latency in milliseconds", example=145)
    ip_address: Optional[str] = Field(None, description="Originating IP address of the request")
    user_agent: Optional[str] = Field(None, description="User agent string from the request header")


class UsageLogCreate(UsageLogBase):
    """
    Schema for creating a new usage log entry. 
    Typically used by internal middleware or gateway services.
    """
    api_key_id: UUID = Field(..., description="The ID of the API key used for the request")


class UsageLogEntry(UsageLogBase):
    """
    Schema for representing a stored usage log entry in the system.
    Used for analytics and usage tracking dashboards.
    """
    id: UUID = Field(..., description="Unique identifier for the log entry")
    api_key_id: UUID = Field(..., description="The ID of the API key associated with this log")
    timestamp: datetime = Field(..., description="The UTC timestamp when the request was logged")

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "api_key_id": "7ba0382d-5431-4940-9660-95159931ce54",
                "endpoint": "/v1/search",
                "method": "POST",
                "status_code": 200,
                "response_time_ms": 89,
                "ip_address": "192.168.1.1",
                "user_agent": "Mozilla/5.0...",
                "timestamp": "2023-10-27T10:00:00Z"
            }
        }


class UsageAnalyticsSummary(BaseModel):
    """
    Schema for aggregated usage statistics.
    """
    total_requests: int
    average_latency_ms: float
    error_rate: float
    success_rate: float
    period_start: datetime
    period_end: datetime