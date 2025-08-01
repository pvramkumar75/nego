#!/bin/bash

echo "Testing Negotiation Creation..."

# Test data
TEST_DATA='{
  "name": "Test Negotiation",
  "supplierEmail": "test@example.com",
  "supplierName": "Test Supplier",
  "currency": "USD",
  "terms": {
    "price": "100",
    "quotedPrice": "120",
    "paymentTerms": "Net 30",
    "freight": "FOB",
    "deliverySchedule": "4 weeks",
    "warranty": "12 months",
    "ldClause": "1% per week"
  }
}'

echo "Creating negotiation..."
RESPONSE=$(curl -s -X POST \
  -H "Content-Type: application/json" \
  -d "$TEST_DATA" \
  http://localhost:3000/api/negotiations)

echo "Response: $RESPONSE"

# Extract unique link from response
UNIQUE_LINK=$(echo $RESPONSE | grep -o '"uniqueLink":"[^"]*' | sed 's/"uniqueLink":"//')

if [ ! -z "$UNIQUE_LINK" ]; then
  echo "Unique link: $UNIQUE_LINK"
  
  echo "Testing negotiation retrieval..."
  FETCH_RESPONSE=$(curl -s http://localhost:3000/api/negotiations/$UNIQUE_LINK)
  echo "Fetch response: $FETCH_RESPONSE"
  
  echo "Testing supplier page access..."
  SUPPLIER_RESPONSE=$(curl -s http://localhost:3000/negotiate/$UNIQUE_LINK)
  if [[ $SUPPLIER_RESPONSE == *"Negotiation Not Found"* ]]; then
    echo "ERROR: Supplier page showing negotiation not found!"
  else
    echo "SUCCESS: Supplier page accessible"
  fi
else
  echo "ERROR: Failed to create negotiation"
fi