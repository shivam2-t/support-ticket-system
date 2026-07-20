## Issue 1: Invalid status transition was accepted

### Problem

OPEN was incorrectly allowed to transition directly to RESOLVED.

### How I Investigated

I reproduced the issue through the API and traced the route, controller and
service.

### How AI Helped

Cursor identified that the controller updated Prisma directly and bypassed
the transition service.

### What I Validated

I confirmed that the service was not being called and reproduced the failure
with an integration test.

### Final Fix

All status changes now pass through the transition service. A regression test
was added for OPEN to RESOLVED.