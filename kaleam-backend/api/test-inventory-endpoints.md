# Inventory Module API Endpoints Test Guide

## Prerequisites
1. Start the backend server: `npm run start:dev`
2. Get a JWT token by logging in: `POST /auth/login`
3. Use the token in Authorization header: `Bearer <token>`

## Test Endpoints

### 1. Warehouses

#### Create Warehouse
```bash
POST http://localhost:3000/warehouses
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Main Warehouse",
  "nameAr": "المستودع الرئيسي",
  "address": "123 Main St",
  "isDefault": true
}
```

#### Get All Warehouses
```bash
GET http://localhost:3000/warehouses
Authorization: Bearer <token>
```

#### Get Warehouse by ID
```bash
GET http://localhost:3000/warehouses/<warehouse-id>
Authorization: Bearer <token>
```

### 2. Units of Measure

#### Create Unit
```bash
POST http://localhost:3000/units-of-measure
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Piece",
  "nameAr": "قطعة",
  "abbreviation": "pcs"
}
```

#### Get All Units
```bash
GET http://localhost:3000/units-of-measure
Authorization: Bearer <token>
```

### 3. Inventory Categories

#### Create Category
```bash
POST http://localhost:3000/inventory-categories
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Cleaning Supplies",
  "nameAr": "مواد التنظيف"
}
```

#### Get All Categories
```bash
GET http://localhost:3000/inventory-categories
Authorization: Bearer <token>
```

### 4. Inventory Items

#### Create Item
```bash
POST http://localhost:3000/inventory-items
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Car Shampoo",
  "nameAr": "شامبو السيارات",
  "unitOfMeasureId": "<unit-id>",
  "categoryId": "<category-id>",
  "costPrice": 25.50,
  "sellingPrice": 35.00,
  "reorderPoint": 10,
  "minStockLevel": 5
}
```

#### Get All Items (with filters)
```bash
GET http://localhost:3000/inventory-items?search=shampoo&page=1&limit=10
Authorization: Bearer <token>
```

#### Get Item by Barcode
```bash
GET http://localhost:3000/inventory-items/barcode/<barcode>
Authorization: Bearer <token>
```

### 5. Stock Movements

#### Create Stock Movement (Receipt)
```bash
POST http://localhost:3000/stock-movements
Authorization: Bearer <token>
Content-Type: application/json

{
  "type": "receipt",
  "warehouseId": "<warehouse-id>",
  "movementDate": "2024-01-15T10:00:00Z",
  "items": [
    {
      "itemId": "<item-id>",
      "quantity": 100,
      "unitCost": 25.50
    }
  ]
}
```

#### Post Movement (to update stock)
```bash
POST http://localhost:3000/stock-movements/<movement-id>/post
Authorization: Bearer <token>
```

#### Get All Movements
```bash
GET http://localhost:3000/stock-movements
Authorization: Bearer <token>
```

### 6. Stock Counts

#### Create Stock Count
```bash
POST http://localhost:3000/stock-counts
Authorization: Bearer <token>
Content-Type: application/json

{
  "warehouseId": "<warehouse-id>",
  "countDate": "2024-01-15T10:00:00Z",
  "items": [
    {
      "itemId": "<item-id>",
      "countedQuantity": 95
    }
  ]
}
```

#### Complete Stock Count (creates adjustments)
```bash
POST http://localhost:3000/stock-counts/<count-id>/complete
Authorization: Bearer <token>
```

## Expected Results

- All endpoints should return 200/201 for successful operations
- All endpoints should return 401 if token is missing/invalid
- All endpoints should return 403 if user has no organization
- All endpoints should return 404 for non-existent resources
- All endpoints should return 400 for validation errors

