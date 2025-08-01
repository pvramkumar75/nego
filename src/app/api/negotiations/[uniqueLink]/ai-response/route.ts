import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ uniqueLink: string }> }
) {
  try {
    const { uniqueLink } = await params
    const { message, negotiationId } = await request.json()

    // Find the negotiation with all related data
    const negotiation = await db.negotiation.findUnique({
      where: { uniqueLink },
      include: {
        terms: true,
        messages: {
          orderBy: { timestamp: 'asc' },
          take: 10 // Get last 10 messages for context
        }
      }
    })

    if (!negotiation) {
      return NextResponse.json(
        { error: 'Negotiation not found' },
        { status: 404 }
      )
    }

    if (negotiation.status === 'CONCLUDED') {
      return NextResponse.json(
        { error: 'Negotiation has been concluded' },
        { status: 400 }
      )
    }

    // Prepare negotiation context for AI
    const termsContext = negotiation.terms
      .filter(term => term.targetValue)
      .map(term => `${term.termType.replace('_', ' ')} - Target: ${term.targetValue}${term.agreedValue ? ` | Agreed: ${term.agreedValue}` : ''}`)
      .join('\n')

    const recentMessages = negotiation.messages
      .map(msg => `${msg.role.replace('_', ' ')}: ${msg.content}`)
      .join('\n')

    // Create AI negotiation prompt
    const systemPrompt = `You are a professional AI negotiation assistant representing a buyer in a supplier negotiation. Your goal is to negotiate the best possible terms while maintaining a positive and professional relationship.

Current negotiation terms:
${termsContext}

Recent conversation:
${recentMessages}

Guidelines:
1. Be professional, polite, and constructive
2. Focus on finding mutually beneficial solutions
3. Use clear, business-appropriate language
4. Be willing to compromise within reasonable limits
5. Always maintain a collaborative tone
6. Respond to the supplier's specific points and concerns
7. Keep responses SHORT, PRECISE, and POINT-WISE
8. Start with PRICE/QUOTED_PRICE terms first, then move to other terms
9. Use bullet points for clarity
10. Each point should be clear and concise
11. Work towards reaching agreements on each term

The supplier just said: "${message}"

Please provide a SHORT, PRECISE response that:
- Starts with price/quoted price discussion
- Uses bullet points (•) for each point
- Is concise and to the point
- Moves the negotiation forward effectively

Format your response as:
• [Point about price/quoted price]
• [Point about payment terms if relevant]
• [Point about other terms if relevant]
• [Next step or question]`

    try {
      const zai = await ZAI.create()
      
      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      })

      const aiResponse = completion.choices[0]?.message?.content || 
        '• Thank you for your proposal\n• Let me review your terms\n• I will respond with our position shortly\n• Looking forward to reaching an agreement'

      // Save the AI response
      const aiMessage = await db.message.create({
        data: {
          content: aiResponse,
          role: 'AI_BOT',
          negotiationId: negotiation.id
        }
      })

      return NextResponse.json(aiMessage)
    } catch (aiError) {
      console.error('AI service error:', aiError)
      
      // Fallback response if AI service fails
      const fallbackMessage = await db.message.create({
        data: {
          content: '• Technical issue detected\n• Please give me a moment to resolve\n• I will respond to your points shortly\n• Thank you for your patience',
          role: 'AI_BOT',
          negotiationId: negotiation.id
        }
      })

      return NextResponse.json(fallbackMessage)
    }
  } catch (error) {
    console.error('Error generating AI response:', error)
    return NextResponse.json(
      { error: 'Failed to generate AI response' },
      { status: 500 }
    )
  }
}