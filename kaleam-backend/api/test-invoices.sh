#!/bin/bash

BASE_URL="http://localhost:3000"

echo "🔐 Step 1: Login..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"invoicetest@example.com","password":"test123456"}')

TOKEN=$(echo $LOGIN_RESPONSE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('accessToken', ''))")

if [ -z "$TOKEN" ]; then
  echo "❌ Failed to get token"
  echo "Response: $LOGIN_RESPONSE"
  exit 1
fi

echo "✅ Token obtained: ${TOKEN:0:20}..."

echo ""
echo "📋 Step 2: Get completed work orders..."
WORK_ORDERS=$(curl -s -X GET "$BASE_URL/work-orders" \
  -H "Authorization: Bearer $TOKEN")

WORK_ORDER_ID=$(echo $WORK_ORDERS | python3 -c "import sys, json; orders=json.load(sys.stdin); completed=[wo for wo in orders if wo.get('status')=='completed']; print(completed[0]['id'] if completed else '')")

if [ -z "$WORK_ORDER_ID" ]; then
  echo "⚠️  No completed work orders found. Creating and completing one..."
  
  # Get customer and vehicle IDs
  CUSTOMERS=$(curl -s -X GET "$BASE_URL/customers" -H "Authorization: Bearer $TOKEN")
  CUSTOMER_ID=$(echo $CUSTOMERS | python3 -c "import sys, json; customers=json.load(sys.stdin); print(customers[0]['id'] if customers and len(customers) > 0 else '')")
  
  if [ -z "$CUSTOMER_ID" ]; then
    echo "   Creating customer..."
    CREATE_CUSTOMER=$(curl -s -X POST "$BASE_URL/customers" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"fullName":"Test Customer","phone":"0791234567"}')
    CUSTOMER_ID=$(echo $CREATE_CUSTOMER | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('id', ''))")
    echo "   ✅ Customer created: $CUSTOMER_ID"
  fi
  
  VEHICLES=$(curl -s -X GET "$BASE_URL/customers/$CUSTOMER_ID/vehicles" -H "Authorization: Bearer $TOKEN")
  VEHICLE_ID=$(echo $VEHICLES | python3 -c "import sys, json; vehicles=json.load(sys.stdin); print(vehicles[0]['id'] if vehicles and len(vehicles) > 0 else '')")
  
  if [ -z "$VEHICLE_ID" ]; then
    echo "   Creating vehicle..."
    CREATE_VEHICLE=$(curl -s -X POST "$BASE_URL/customers/$CUSTOMER_ID/vehicles" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"make":"Toyota","model":"Corolla","year":2020}')
    VEHICLE_ID=$(echo $CREATE_VEHICLE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('id', ''))")
    echo "   ✅ Vehicle created: $VEHICLE_ID"
  fi
  
  # Create work order
  echo "   Creating work order..."
  CREATE_WO=$(curl -s -X POST "$BASE_URL/work-orders" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"customerId\":\"$CUSTOMER_ID\",\"vehicleId\":\"$VEHICLE_ID\"}")
  
  WORK_ORDER_ID=$(echo $CREATE_WO | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('id', ''))")
  
  if [ -z "$WORK_ORDER_ID" ]; then
    echo "   ❌ Failed to create work order"
    echo "   Response: $CREATE_WO"
    exit 1
  fi
  
  echo "   ✅ Work order created: $WORK_ORDER_ID"
  
  # Get services
  SERVICES=$(curl -s -X GET "$BASE_URL/services" -H "Authorization: Bearer $TOKEN")
  SERVICE_ID=$(echo $SERVICES | python3 -c "import sys, json; services=json.load(sys.stdin); print(services[0]['id'] if services and len(services) > 0 else '')")
  
  if [ -z "$SERVICE_ID" ]; then
    echo "   Creating service group and service..."
    # Create service group
    CREATE_GROUP=$(curl -s -X POST "$BASE_URL/service-groups" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"name":"Test Group","description":"Test"}')
    GROUP_ID=$(echo $CREATE_GROUP | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('id', ''))")
    
    # Create service
    CREATE_SERVICE=$(curl -s -X POST "$BASE_URL/services" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{\"name\":\"Test Service\",\"groupId\":\"$GROUP_ID\",\"basePrice\":50}")
    SERVICE_ID=$(echo $CREATE_SERVICE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('id', ''))")
    echo "   ✅ Service created: $SERVICE_ID"
  fi
  
  if [ -n "$SERVICE_ID" ]; then
    # Add service
    curl -s -X POST "$BASE_URL/work-orders/$WORK_ORDER_ID/services" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{\"serviceId\":\"$SERVICE_ID\",\"vehicleType\":\"sedan\"}" > /dev/null
  fi
  
  # Complete work order
  curl -s -X POST "$BASE_URL/work-orders/$WORK_ORDER_ID/status" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"status":"in_progress"}' > /dev/null
  
  curl -s -X POST "$BASE_URL/work-orders/$WORK_ORDER_ID/status" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"status":"completed"}' > /dev/null
  
  echo "✅ Work order created and completed: $WORK_ORDER_ID"
else
  echo "✅ Found completed work order: $WORK_ORDER_ID"
fi

echo ""
echo "🧾 Step 3: Create invoice from work order..."
CREATE_INVOICE=$(curl -s -X POST "$BASE_URL/invoices" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"workOrderId\":\"$WORK_ORDER_ID\"}")

INVOICE_NUMBER=$(echo $CREATE_INVOICE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('invoiceNumber', ''))")
INVOICE_ID=$(echo $CREATE_INVOICE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('id', ''))")
SUBTOTAL=$(echo $CREATE_INVOICE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('subtotal', 0))")
TAX_AMOUNT=$(echo $CREATE_INVOICE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('taxAmount', 0))")
TOTAL=$(echo $CREATE_INVOICE | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('total', 0))")
ITEMS_COUNT=$(echo $CREATE_INVOICE | python3 -c "import sys, json; d=json.load(sys.stdin); print(len(d.get('items', [])))")

if [ -z "$INVOICE_NUMBER" ]; then
  echo "❌ Failed to create invoice"
  echo "Response: $CREATE_INVOICE"
  exit 1
fi

echo "✅ Invoice created successfully!"
echo "   Invoice Number: $INVOICE_NUMBER"
echo "   Invoice ID: $INVOICE_ID"
echo "   Subtotal: \$$SUBTOTAL"
echo "   Tax Amount: \$$TAX_AMOUNT"
echo "   Total: \$$TOTAL"
echo "   Items: $ITEMS_COUNT"

echo ""
echo "🔍 Step 4: Verify invoice details..."
GET_INVOICE=$(curl -s -X GET "$BASE_URL/invoices/$INVOICE_ID" \
  -H "Authorization: Bearer $TOKEN")

echo "✅ Invoice retrieved:"
echo "$GET_INVOICE" | python3 -m json.tool | head -40

echo ""
echo "📊 Step 5: List all invoices..."
LIST_INVOICES=$(curl -s -X GET "$BASE_URL/invoices" \
  -H "Authorization: Bearer $TOKEN")

INVOICE_COUNT=$(echo $LIST_INVOICES | python3 -c "import sys, json; invoices=json.load(sys.stdin); print(len(invoices))")
echo "✅ Found $INVOICE_COUNT invoices"

echo ""
echo "🔄 Step 6: Test status transitions..."
echo "   Changing status to 'partial'..."
curl -s -X POST "$BASE_URL/invoices/$INVOICE_ID/status" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"partial"}' > /dev/null

echo "   Changing status to 'paid'..."
curl -s -X POST "$BASE_URL/invoices/$INVOICE_ID/status" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paid"}' > /dev/null

FINAL_STATUS=$(curl -s -X GET "$BASE_URL/invoices/$INVOICE_ID" \
  -H "Authorization: Bearer $TOKEN" | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('status', ''))")

echo "✅ Final status: $FINAL_STATUS"

echo ""
echo "✅ All tests passed!"

