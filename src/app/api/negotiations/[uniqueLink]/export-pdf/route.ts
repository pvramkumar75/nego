import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ uniqueLink: string }> }
) {
  try {
    const { uniqueLink } = await params

    // Find the negotiation with all related data
    const negotiation = await db.negotiation.findUnique({
      where: { uniqueLink },
      include: {
        buyer: true,
        terms: true,
        messages: {
          orderBy: { timestamp: 'asc' }
        }
      }
    })

    if (!negotiation) {
      return NextResponse.json(
        { error: 'Negotiation not found' },
        { status: 404 }
      )
    }

    // Generate HTML content for PDF
    const htmlContent = generateNegotiationHTML(negotiation)

    // For now, return HTML content that can be saved as PDF
    // In a production environment, you would use a PDF library like Puppeteer or jsPDF
    return new NextResponse(htmlContent, {
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `attachment; filename="negotiation-${negotiation.name}.html"`
      }
    })
  } catch (error) {
    console.error('Error exporting negotiation:', error)
    return NextResponse.json(
      { error: 'Failed to export negotiation' },
      { status: 500 }
    )
  }
}

function generateNegotiationHTML(negotiation: any) {
  const termsHTML = negotiation.terms
    .map((term: any) => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${term.termType.replace('_', ' ')}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${term.targetValue || 'N/A'}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${term.agreedValue || 'Not agreed'}</td>
      </tr>
    `).join('')

  const messagesHTML = negotiation.messages
    .map((message: any) => `
      <div style="margin-bottom: 16px; padding: 12px; background-color: ${getRoleBackgroundColor(message.role)}; border-radius: 8px;">
        <div style="font-weight: bold; margin-bottom: 4px;">
          ${message.role.replace('_', ' ')} - ${new Date(message.timestamp).toLocaleString()}
        </div>
        <div>${message.content}</div>
      </div>
    `).join('')

  return `
<!DOCTYPE html>
<html>
<head>
    <title>Negotiation Summary - ${negotiation.name}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
        .header { text-align: center; margin-bottom: 30px; }
        .section { margin-bottom: 30px; }
        .section h2 { color: #333; border-bottom: 2px solid #333; padding-bottom: 5px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { padding: 8px; text-align: left; border: 1px solid #ddd; }
        th { background-color: #f2f2f2; }
        .status { padding: 4px 8px; border-radius: 4px; font-weight: bold; }
        .active { background-color: #d4edda; color: #155724; }
        .concluded { background-color: #f8d7da; color: #721c24; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Negotiation Summary</h1>
        <h2>${negotiation.name}</h2>
    </div>

    <div class="section">
        <h2>Negotiation Details</h2>
        <p><strong>Buyer:</strong> ${negotiation.buyer.name} (${negotiation.buyer.email})</p>
        <p><strong>Supplier:</strong> ${negotiation.supplierName || 'Not specified'}</p>
        <p><strong>Status:</strong> <span class="status ${negotiation.status.toLowerCase()}">${negotiation.status}</span></p>
        <p><strong>Created:</strong> ${new Date(negotiation.createdAt).toLocaleString()}</p>
        ${negotiation.concludedAt ? `<p><strong>Concluded:</strong> ${new Date(negotiation.concludedAt).toLocaleString()}</p>` : ''}
    </div>

    <div class="section">
        <h2>Negotiation Terms</h2>
        <table>
            <thead>
                <tr>
                    <th>Term Type</th>
                    <th>Target Value</th>
                    <th>Agreed Value</th>
                </tr>
            </thead>
            <tbody>
                ${termsHTML}
            </tbody>
        </table>
    </div>

    <div class="section">
        <h2>Negotiation Transcript</h2>
        ${messagesHTML}
    </div>

    <div class="section">
        <p><em>Generated on ${new Date().toLocaleString()}</em></p>
    </div>
</body>
</html>
  `
}

function getRoleBackgroundColor(role: string) {
  switch (role) {
    case 'AI_BOT':
      return '#e3f2fd'
    case 'SUPPLIER':
      return '#e8f5e8'
    case 'BUYER':
      return '#f3e5f5'
    case 'SYSTEM':
      return '#fff3e0'
    default:
      return '#f5f5f5'
  }
}