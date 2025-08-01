import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, supplierEmail, supplierName, currency, terms } = body

    // Create a unique link for the negotiation
    const uniqueLink = uuidv4()

    // Create or find buyer (for demo, we'll use a fixed buyer)
    let buyer = await db.user.findFirst({
      where: { email: 'buyer@demo.com' }
    })

    if (!buyer) {
      buyer = await db.user.create({
        data: {
          email: 'buyer@demo.com',
          name: 'Demo Buyer'
        }
      })
    }

    // Create the negotiation
    const negotiation = await db.negotiation.create({
      data: {
        name,
        buyerId: buyer.id,
        supplierEmail,
        supplierName,
        currency: currency || 'USD',
        uniqueLink,
        terms: {
          create: [
            { termType: 'PRICE', targetValue: terms.price || '' },
            { termType: 'QUOTED_PRICE', targetValue: terms.quotedPrice || '' },
            { termType: 'PAYMENT_TERMS', targetValue: terms.paymentTerms || '' },
            { termType: 'FREIGHT', targetValue: terms.freight || '' },
            { termType: 'DELIVERY_SCHEDULE', targetValue: terms.deliverySchedule || '' },
            { termType: 'WARRANTY', targetValue: terms.warranty || '' },
            { termType: 'LD_CLAUSE', targetValue: terms.ldClause || '' }
          ]
        }
      },
      include: {
        terms: true
      }
    })

    return NextResponse.json({ 
      success: true, 
      uniqueLink: negotiation.uniqueLink,
      negotiationId: negotiation.id 
    })
  } catch (error) {
    console.error('Error creating negotiation:', error)
    return NextResponse.json(
      { error: 'Failed to create negotiation', details: error.message },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const negotiations = await db.negotiation.findMany({
      include: {
        buyer: true,
        messages: {
          orderBy: { timestamp: 'asc' }
        },
        terms: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ negotiations })
  } catch (error) {
    console.error('Error fetching negotiations:', error)
    return NextResponse.json(
      { error: 'Failed to fetch negotiations' },
      { status: 500 }
    )
  }
}