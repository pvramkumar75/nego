'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Link as LinkIcon, Copy, CheckCircle } from 'lucide-react'

interface NegotiationTerm {
  price: string
  quotedPrice: string
  paymentTerms: string
  freight: string
  deliverySchedule: string
  warranty: string
  ldClause: string
}

interface NegotiationData {
  name: string
  supplierEmail: string
  supplierName: string
  currency: string
  terms: NegotiationTerm
}

export default function Home() {
  const [negotiationData, setNegotiationData] = useState<NegotiationData>({
    name: '',
    supplierEmail: '',
    supplierName: '',
    currency: 'USD',
    terms: {
      price: '',
      quotedPrice: '',
      paymentTerms: '',
      freight: '',
      deliverySchedule: '',
      warranty: '',
      ldClause: ''
    }
  })
  
  const [generatedLink, setGeneratedLink] = useState<string>('')
  const [isCopied, setIsCopied] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(false)

  const handleInputChange = (field: keyof NegotiationData, value: string) => {
    setNegotiationData(prev => ({ ...prev, [field]: value }))
  }

  const handleTermChange = (term: keyof NegotiationTerm, value: string) => {
    setNegotiationData(prev => ({
      ...prev,
      terms: { ...prev.terms, [term]: value }
    }))
  }

  const handleStartNegotiation = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/negotiations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(negotiationData)
      })
      
      const responseData = await response.json()
      
      if (response.ok) {
        const { uniqueLink } = responseData
        const fullLink = `${window.location.origin}/negotiate/${uniqueLink}`
        setGeneratedLink(fullLink)
        
        // Reset form after successful creation
        setNegotiationData({
          name: '',
          supplierEmail: '',
          supplierName: '',
          currency: 'USD',
          terms: {
            price: '',
            quotedPrice: '',
            paymentTerms: '',
            freight: '',
            deliverySchedule: '',
            warranty: '',
            ldClause: ''
          }
        })
      } else {
        console.error('Server error:', responseData)
        alert(`Error: ${responseData.error || 'Failed to create negotiation'}`)
      }
    } catch (error) {
      console.error('Error creating negotiation:', error)
      alert('Failed to create negotiation. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedLink)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error('Error copying to clipboard:', error)
    }
  }

  const cleanupDatabase = async () => {
    if (confirm('Are you sure you want to clean up all negotiations? This is for testing purposes only.')) {
      try {
        const response = await fetch('/api/cleanup', {
          method: 'POST'
        })
        
        if (response.ok) {
          alert('Database cleaned successfully!')
          setGeneratedLink('') // Clear the generated link
        } else {
          alert('Failed to clean database')
        }
      } catch (error) {
        console.error('Error cleaning database:', error)
        alert('Failed to clean database')
      }
    }
  }

  const isFormValid = negotiationData.name && 
    negotiationData.supplierEmail && 
    Object.values(negotiationData.terms).some(value => value.trim() !== '')

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-between">
            <Link href="/dashboard">
              <Button variant="outline">
                View Dashboard
              </Button>
            </Link>
            <h1 className="text-4xl font-bold text-slate-800">Supplier Negotiation Platform</h1>
            <Button onClick={cleanupDatabase} variant="outline" size="sm">
              Cleanup DB
            </Button>
          </div>
          <p className="text-lg text-slate-600">AI-powered negotiation assistant for optimal supplier terms</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span>Create New Negotiation</span>
              <Badge variant="secondary">Beta</Badge>
            </CardTitle>
            <CardDescription>
              Set up your negotiation parameters and generate a secure link for your supplier
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="terms">Negotiation Terms</TabsTrigger>
              </TabsList>
              
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="negotiationName">Negotiation Name</Label>
                    <Input
                      id="negotiationName"
                      placeholder="e.g., Q4 2024 Component Procurement"
                      value={negotiationData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select value={negotiationData.currency} onValueChange={(value) => handleInputChange('currency', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR (₹)</SelectItem>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="supplierEmail">Supplier Email</Label>
                    <Input
                      id="supplierEmail"
                      type="email"
                      placeholder="supplier@company.com"
                      value={negotiationData.supplierEmail}
                      onChange={(e) => handleInputChange('supplierEmail', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="supplierName">Supplier Name (Optional)</Label>
                    <Input
                      id="supplierName"
                      placeholder="ABC Supplier Ltd."
                      value={negotiationData.supplierName}
                      onChange={(e) => handleInputChange('supplierName', e.target.value)}
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="terms" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Target Price</Label>
                    <Input
                      id="price"
                      placeholder="e.g., 100 per unit"
                      value={negotiationData.terms.price}
                      onChange={(e) => handleTermChange('price', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="quotedPrice">Quoted Price</Label>
                    <Input
                      id="quotedPrice"
                      placeholder="e.g., 120 per unit"
                      value={negotiationData.terms.quotedPrice}
                      onChange={(e) => handleTermChange('quotedPrice', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="paymentTerms">Payment Terms</Label>
                    <Input
                      id="paymentTerms"
                      placeholder="e.g., Net 30 days"
                      value={negotiationData.terms.paymentTerms}
                      onChange={(e) => handleTermChange('paymentTerms', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="freight">Freight Terms</Label>
                    <Input
                      id="freight"
                      placeholder="e.g., FOB Origin"
                      value={negotiationData.terms.freight}
                      onChange={(e) => handleTermChange('freight', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="deliverySchedule">Delivery Schedule</Label>
                    <Input
                      id="deliverySchedule"
                      placeholder="e.g., 4 weeks from order"
                      value={negotiationData.terms.deliverySchedule}
                      onChange={(e) => handleTermChange('deliverySchedule', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="warranty">Warranty Terms</Label>
                    <Input
                      id="warranty"
                      placeholder="e.g., 12 months warranty"
                      value={negotiationData.terms.warranty}
                      onChange={(e) => handleTermChange('warranty', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="ldClause">LD Clause</Label>
                    <Textarea
                      id="ldClause"
                      placeholder="e.g., 1% per week delay, max 10%"
                      value={negotiationData.terms.ldClause}
                      onChange={(e) => handleTermChange('ldClause', e.target.value)}
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            
            <div className="mt-6 flex justify-center">
              <Button 
                onClick={handleStartNegotiation}
                disabled={!isFormValid || isLoading}
                className="w-full md:w-auto"
              >
                {isLoading ? 'Creating...' : 'Start Negotiation'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {generatedLink && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LinkIcon className="w-5 h-5" />
                Negotiation Link Generated
              </CardTitle>
              <CardDescription>
                Share this secure link with your supplier to begin negotiation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
                <Input
                  value={generatedLink}
                  readOnly
                  className="flex-1"
                />
                <Button
                  onClick={copyToClipboard}
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                >
                  {isCopied ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <p className="text-sm text-slate-600 mt-2">
                Send this link via email or WhatsApp to your supplier
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}