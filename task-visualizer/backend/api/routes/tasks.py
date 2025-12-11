"""
Tasks endpoints - proxy to ICEYE Tasking API v2.

This is a thin proxy that forwards requests to the ICEYE API.
Validation is handled by the ICEYE API to keep this code simple and maintainable.
For production use, consider adding input validation and rate limiting.
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import httpx
from api.config import ICEYE_API_URL
from api.routes.auth import get_iceye_token

router = APIRouter()

@router.get("")
async def list_tasks(
    limit: Optional[int] = Query(None, ge=1, le=200),
    cursor: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    contract_id: Optional[str] = Query(None, alias="contractID"),
    created_after: Optional[str] = Query(None),
    created_before: Optional[str] = Query(None),
    sort: Optional[str] = Query(None, description="Sort order, e.g., 'createdAt-DESC'")
):
    """
    List all tasks accessible to the current user.
    
    Supports filtering by status, contract ID, and date range.
    Supports pagination via cursor and limit.
    
    API: GET /tasking/v2/tasks
    API Reference: https://docs.iceye.com/constellation/api/specification/tasking/v2/#operation/getTasks
    Guide: https://docs.iceye.com/constellation/api/tasking/list-tasks/
    """
    token = await get_iceye_token()
    
    # Build query parameters
    params = {}
    if limit is not None:
        params["limit"] = limit
    if cursor:
        params["cursor"] = cursor
    if status:
        params["status"] = status
    if contract_id:
        params["contractID"] = contract_id
    if created_after:
        params["createdAfter"] = created_after
    if created_before:
        params["createdBefore"] = created_before
    if sort:
        params["sort"] = sort
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{ICEYE_API_URL}/tasking/v2/tasks",
            headers={"Authorization": f"Bearer {token}"},
            params=params,
            timeout=30.0
        )
    
    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail=f"Failed to list tasks: {response.text}"
        )
    
    result = response.json()
    # Log for debugging (remove in production)
    import logging
    logger = logging.getLogger(__name__)
    logger.info(f"List tasks response: {len(result.get('data', result if isinstance(result, list) else []))} tasks")
    
    return result

@router.get("/{task_id}")
async def get_task(task_id: str):
    """
    Get current status and details of a task.
    
    API: GET /tasking/v2/tasks/{taskId}
    API Reference: https://docs.iceye.com/constellation/api/specification/tasking/v2/#operation/getTask
    Guide: https://docs.iceye.com/constellation/api/tasking/get-task/
    """
    token = await get_iceye_token()
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{ICEYE_API_URL}/tasking/v2/tasks/{task_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail=f"Failed to get task: {response.text}"
        )
    
    return response.json()

@router.get("/{task_id}/products")
async def get_task_products(task_id: str):
    """
    Get products for a task.
    
    Products are available when task status is FULFILLED or DONE.
    - FULFILLED: SLA products are ready (initial delivery)
    - DONE: All products are ready (final delivery)
    
    API: GET /tasking/v2/tasks/{taskId}/products
    API Reference: https://docs.iceye.com/constellation/api/specification/tasking/v2/#operation/listTaskProducts
    Guide: https://docs.iceye.com/constellation/api/tasking/task-products/
    """
    token = await get_iceye_token()
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{ICEYE_API_URL}/tasking/v2/tasks/{task_id}/products",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail=f"Failed to get products: {response.text}"
        )
    
    return response.json()

@router.get("/{task_id}/scene")
async def get_task_scene(task_id: str):
    """
    Get scene details for a scheduled task.
    
    Available when task status is ACTIVE, FULFILLED, or DONE.
    
    API: GET /tasking/v2/tasks/{taskId}/scene
    API Reference: https://docs.iceye.com/constellation/api/specification/tasking/v2/#operation/getTaskScene
    Guide: https://docs.iceye.com/constellation/api/tasking/get-task-scene/
    """
    token = await get_iceye_token()
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{ICEYE_API_URL}/tasking/v2/tasks/{task_id}/scene",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail=f"Failed to get scene: {response.text}"
        )
    
    return response.json()
