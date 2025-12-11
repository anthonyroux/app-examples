"""
Contracts endpoints - fetch available contracts from ICEYE.

Contracts define what imaging capabilities and parameters you can use
when creating tasking requests (e.g., imaging modes, priorities, SLAs).
"""
from fastapi import APIRouter, HTTPException
import httpx
from api.config import ICEYE_API_URL
from api.routes.auth import get_iceye_token

router = APIRouter()

@router.get("")
async def get_contracts():
    """
    Get list of available contracts.
    Contracts define what imaging capabilities you can use when creating tasks.
    
    API: GET /company/v1/contracts
    API Reference: https://docs.iceye.com/constellation/api/specification/company/v1/#operation/ListContracts
    Guide: https://docs.iceye.com/constellation/api/company/list-contracts/
    """
    token = await get_iceye_token()
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{ICEYE_API_URL}/company/v1/contracts",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail=f"Failed to fetch contracts: {response.text}"
        )
    
    return response.json()
