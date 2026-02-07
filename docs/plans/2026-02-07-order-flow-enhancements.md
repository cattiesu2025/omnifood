# Order Flow Enhancements Design

**Status: Implemented**

## Overview
Two user flow improvements for the orders page:
1. Click meal images in week grid to view order details
2. Require address selection when adding/editing meals

## Feature 1: Order Info Popup

### Trigger
Click on any `.day-meal-slot` element in the weekly calendar grid.

### Popup Content
- **Delivery date** - formatted date
- **All meals** - list with images, names, calories
- **Order status** - styled badge (pending/confirmed/preparing/delivered)
- **Delivery address** - full address string

### Implementation
1. Add new "view-only" modal (`order-view-modal`) to `orders.html`
2. Add `viewOrderDetails(orderId)` function to `account.js`
3. Attach click handlers to `.day-meal-slot` elements
4. Fetch order details via `GET /api/v1/orders/:id`
5. Render read-only order info in modal

### UI Design
- Reuse existing modal styling
- No edit functionality - just view
- Close button only

## Feature 2: Address Selection in Meal Modal

### Trigger
When opening meal selection modal (new order or edit order).

### Behavior
1. Fetch user addresses via `GET /api/v1/users/addresses`
2. If addresses exist:
   - Show dropdown at top of modal
   - Pre-select default address (or first if no default)
   - User can change selection
3. If no addresses:
   - Show empty state message
   - "Add Address in Settings" button linking to `settings.html`
   - Hide meal selection UI until address exists
4. Save button disabled until:
   - Address is selected AND
   - Required meal count is met

### Backend Changes
- `POST /api/v1/orders` - add `addressId` to request body
- `PATCH /api/v1/orders/:id` - allow updating `addressId`
- Order response should include address details

### UI Changes
- Add address section to modal header area
- Add address dropdown component
- Add empty state for no addresses

## Files to Modify

### Frontend
- `frontend/account/orders.html` - add view modal, address UI in customize modal
- `frontend/js/account.js` - add view function, address fetching/selection logic
- `frontend/css/account.css` - styles for view modal, address dropdown

### Backend
- `backend/src/controllers/orders.ts` - handle addressId in create/update
- `backend/src/routes/orders.ts` - update validation if needed
- `backend/prisma/schema.prisma` - may need to add address relation to Order (check existing schema)

## Implementation Order
1. Check Prisma schema for Order-Address relationship
2. Update backend to accept/return addressId on orders
3. Add order view modal (Feature 1)
4. Add address selection to meal modal (Feature 2)
5. Test both features together
