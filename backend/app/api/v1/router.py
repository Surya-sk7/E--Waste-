"""Central API v1 router aggregating all versioned endpoint routers."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    admin_collectors,
    admin_recyclers,
    admin_rewards,
    ai,
    auth,
    certificates,
    collectors,
    complaints,
    health,
    listings,
    marketplace,
    notifications,
    offers,
    orders,
    pickups,
    recyclers,
    reviews,
    rewards,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(listings.router)
api_v1_router.include_router(marketplace.router)
api_v1_router.include_router(offers.router)
api_v1_router.include_router(orders.router)
api_v1_router.include_router(recyclers.router)
api_v1_router.include_router(admin_recyclers.router)
api_v1_router.include_router(reviews.router)
api_v1_router.include_router(collectors.router)
api_v1_router.include_router(admin_collectors.router)
api_v1_router.include_router(pickups.router)
api_v1_router.include_router(ai.router)
api_v1_router.include_router(rewards.router)
api_v1_router.include_router(admin_rewards.router)
api_v1_router.include_router(certificates.router)
api_v1_router.include_router(notifications.router)
api_v1_router.include_router(complaints.router)
api_v1_router.include_router(admin.router)
