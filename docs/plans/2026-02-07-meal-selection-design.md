# Meal Selection Feature Design

**Date:** 2026-02-07
**Goal:** Allow subscribed users to customize their daily meal selections from the Orders page.

---

## User Flow

1. User goes to **Orders page** → sees upcoming deliveries
2. Each order card shows: delivery date, meals, status, and **"Customize" button**
3. Button is disabled with "Cutoff passed" if past 48hr cutoff (`canCustomize: false`)
4. User clicks "Customize" → Modal opens showing:
   - Current meals for that order (selected)
   - Available meals grid to choose from
5. User selects replacement meals → clicks "Save Changes"
6. Modal closes, order list refreshes with updated meals

---

## UI Components

### Orders List Updates
- Show meal names/thumbnails on each order card
- Add "Customize" button (disabled if `canCustomize` is false)

### Order Customization Modal
```
┌─────────────────────────────────────────────────┐
│  Customize Order - Fri, Feb 14          [X]     │
├─────────────────────────────────────────────────┤
│  YOUR SELECTION (2 of 2 meals)                  │
│  ┌─────────┐ ┌─────────┐                        │
│  │ Meal 1  │ │ Meal 2  │                        │
│  │   [x]   │ │   [x]   │                        │
│  └─────────┘ └─────────┘                        │
├─────────────────────────────────────────────────┤
│  AVAILABLE MEALS                                │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐               │
│  │     │ │     │ │     │ │     │               │
│  │ [+] │ │ [+] │ │ [+] │ │ [+] │               │
│  └─────┘ └─────┘ └─────────────────────────────┤
│                                                 │
│        [Cancel]  [Save Changes]                 │
└─────────────────────────────────────────────────┘
```

- Meal cards show: image, name, calories, category
- Selection enforces meal count from subscription

---

## Technical Implementation

### Files to Modify

1. **frontend/account/orders.html**
   - Update modal markup for meal customization

2. **frontend/js/account.js**
   - `viewOrder(orderId)` - fetch order details, open modal
   - `loadAvailableMeals()` - fetch from GET /meals
   - `addMealToSelection(mealId)` - add meal to local state
   - `removeMealFromSelection(mealId)` - remove meal from local state
   - `saveOrderCustomization()` - PATCH /orders/:id
   - Update `renderOrdersList()` - show meals, customize button state

3. **frontend/css/account.css**
   - Modal meal grid styles
   - Selected meals section
   - Meal card styles

### API Endpoints Used (existing)

- `GET /orders/:id` - order with meals and `canCustomize` flag
- `GET /meals` - available meals list
- `PATCH /orders/:id` - update order items `{ items: [{ mealId, quantity }] }`

---

## Edge Cases

- **Meal count:** Must select exact number of meals subscription allows
- **48hr cutoff:** Button disabled, backend also validates
- **Unavailable meals:** Only show `isAvailable: true`
- **Empty selection:** Save button disabled if incomplete
- **Loading states:** Spinner while fetching/saving
- **Errors:** Inline error message in modal

---

## Implementation Tasks

1. Update orders.html modal markup
2. Add meal card styles to account.css
3. Implement viewOrder() to fetch and display order
4. Implement loadAvailableMeals()
5. Add meal selection state management (add/remove)
6. Implement saveOrderCustomization()
7. Update renderOrdersList() to show meals and button state
