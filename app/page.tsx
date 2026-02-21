'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn, generateUUID } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import {
  FiMessageSquare,
  FiSend,
  FiCheck,
  FiChevronRight,
  FiDownload,
  FiUser,
  FiArrowRight,
  FiArrowDown,
  FiActivity,
  FiTarget,
  FiUsers,
  FiGitBranch,
  FiLink,
  FiSmile,
  FiAlertTriangle,
  FiShield,
  FiTrendingUp,
  FiLayout,
  FiEye,
  FiBox,
  FiCircle,
  FiLoader,
  FiCheckCircle,
  FiXCircle,
  FiChevronDown,
  FiChevronUp,
  FiRefreshCw,
  FiZap,
  FiMonitor,
  FiSmartphone,
  FiMaximize2
} from 'react-icons/fi'

// ============================================================
// CONSTANTS
// ============================================================

const REQUIREMENTS_AGENT_ID = '6999839ee6cce9ba73b56e09'
const WORKFLOW_AGENT_ID = '699983c28d37e909decd6cbd'
const MOCKUP_AGENT_ID = '699983c2059cef658bf46f3e'

const THEME_VARS = {
  '--background': '160 30% 4%',
  '--foreground': '160 20% 95%',
  '--card': '160 30% 6%',
  '--card-foreground': '160 20% 95%',
  '--popover': '160 30% 9%',
  '--popover-foreground': '160 20% 95%',
  '--primary': '160 20% 95%',
  '--primary-foreground': '160 30% 10%',
  '--secondary': '160 25% 12%',
  '--secondary-foreground': '160 20% 95%',
  '--accent': '160 70% 40%',
  '--accent-foreground': '160 20% 98%',
  '--destructive': '0 63% 31%',
  '--muted': '160 22% 15%',
  '--muted-foreground': '160 15% 60%',
  '--border': '160 22% 15%',
  '--input': '160 22% 20%',
  '--ring': '160 70% 40%',
  '--radius': '0.75rem',
} as React.CSSProperties

type Stage = 'landing' | 'chat' | 'summary' | 'workflow' | 'mockup' | 'export'

const STAGES: { key: Stage; label: string }[] = [
  { key: 'landing', label: 'Start' },
  { key: 'chat', label: 'Describe' },
  { key: 'summary', label: 'Review' },
  { key: 'workflow', label: 'Workflow' },
  { key: 'mockup', label: 'Preview' },
  { key: 'export', label: 'Export' },
]

const TOPICS = [
  { key: 'purpose', label: 'Purpose & Goals', icon: FiTarget },
  { key: 'audience', label: 'Target Users', icon: FiUsers },
  { key: 'flows', label: 'Conversation Flows', icon: FiGitBranch },
  { key: 'integrations', label: 'Integrations', icon: FiLink },
  { key: 'tone', label: 'Tone & Personality', icon: FiSmile },
  { key: 'escalation', label: 'Escalation Paths', icon: FiAlertTriangle },
  { key: 'edge_cases', label: 'Edge Cases', icon: FiShield },
]

// Interfaces
interface ChatMessage {
  sender: 'bot' | 'user'
  text: string
  timestamp: number
}

interface RequirementsSummary {
  chatbot_name?: string
  purpose?: string
  target_audience?: string
  conversation_flows?: string[]
  integrations?: string[]
  tone?: string
  escalation_rules?: string[]
  edge_cases?: string[]
  success_metrics?: string[]
}

interface WorkflowNode {
  id: string
  label: string
  node_type: string
  description: string
}

interface WorkflowEdge {
  from_node: string
  to_node: string
  label: string
  condition: string
}

interface WorkflowData {
  message?: string
  workflow_title?: string
  nodes?: WorkflowNode[]
  edges?: WorkflowEdge[]
}

interface MockupMessage {
  sender: string
  text: string
  quick_replies?: string[]
}

interface SampleConversation {
  title: string
  scenario: string
  messages: MockupMessage[]
}

interface UIRecommendations {
  widget_position?: string
  widget_size?: string
  primary_color?: string
  avatar_style?: string
  chat_bubble_style?: string
  mobile_behavior?: string
}

interface ToneExample {
  scenario: string
  example_message: string
}

interface MockupData {
  message?: string
  sample_conversations?: SampleConversation[]
  ui_recommendations?: UIRecommendations
  tone_examples?: ToneExample[]
}

// Sample data
const SAMPLE_REQUIREMENTS: RequirementsSummary = {
  chatbot_name: 'HelperBot Pro',
  purpose: 'Customer support automation for an e-commerce platform, handling order inquiries, returns, and product recommendations',
  target_audience: 'Online shoppers aged 18-55, primarily mobile users who expect fast and conversational support',
  conversation_flows: [
    'Order status tracking and updates',
    'Return and refund initiation',
    'Product search and recommendations',
    'Shipping and delivery inquiries',
    'Account management and password reset',
  ],
  integrations: ['Shopify API', 'Stripe Payments', 'SendGrid Email', 'Zendesk Ticketing', 'Google Analytics'],
  tone: 'Friendly, professional, and empathetic. Uses conversational language without being overly casual.',
  escalation_rules: [
    'Escalate to human agent after 3 failed resolution attempts',
    'Immediate escalation for billing disputes over $100',
    'Transfer to specialist team for technical product issues',
    'Priority escalation for VIP/loyalty program members',
  ],
  edge_cases: [
    'User sends only emojis or single characters',
    'Multiple simultaneous order inquiries in one session',
    'User switches language mid-conversation',
    'Network timeout during payment processing flow',
    'User provides invalid or expired order numbers',
  ],
  success_metrics: [
    'First contact resolution rate > 80%',
    'Average handling time < 3 minutes',
    'Customer satisfaction score > 4.2/5',
    'Escalation rate < 15%',
    'Bot containment rate > 70%',
  ],
}

const SAMPLE_WORKFLOW: WorkflowData = {
  message: 'Generated a comprehensive workflow covering all conversation flows, decision points, and integration hooks for HelperBot Pro.',
  workflow_title: 'HelperBot Pro - Customer Support Workflow',
  nodes: [
    { id: 'start', label: 'Welcome & Greeting', node_type: 'start', description: 'Initial greeting with quick reply options' },
    { id: 'intent', label: 'Intent Detection', node_type: 'decision', description: 'Classify user intent from message' },
    { id: 'order_lookup', label: 'Order Lookup', node_type: 'integration', description: 'Query Shopify API for order details' },
    { id: 'order_status', label: 'Order Status Response', node_type: 'message', description: 'Display order tracking information' },
    { id: 'return_check', label: 'Return Eligibility', node_type: 'decision', description: 'Check return window and product condition' },
    { id: 'return_process', label: 'Process Return', node_type: 'action', description: 'Initiate return via Shopify and Stripe' },
    { id: 'product_search', label: 'Product Search', node_type: 'integration', description: 'Search product catalog for recommendations' },
    { id: 'product_results', label: 'Show Recommendations', node_type: 'message', description: 'Display product cards with buy buttons' },
    { id: 'escalate', label: 'Human Handoff', node_type: 'escalation', description: 'Transfer to Zendesk with conversation context' },
    { id: 'fallback', label: 'Fallback Handler', node_type: 'fallback', description: 'Handle unrecognized inputs gracefully' },
    { id: 'end', label: 'Session End', node_type: 'end', description: 'Thank user and collect feedback' },
  ],
  edges: [
    { from_node: 'start', to_node: 'intent', label: 'User responds', condition: 'Any input received' },
    { from_node: 'intent', to_node: 'order_lookup', label: 'Order inquiry', condition: 'Intent = order_status' },
    { from_node: 'intent', to_node: 'return_check', label: 'Return request', condition: 'Intent = return' },
    { from_node: 'intent', to_node: 'product_search', label: 'Product question', condition: 'Intent = product' },
    { from_node: 'intent', to_node: 'fallback', label: 'Unknown', condition: 'No intent matched' },
    { from_node: 'order_lookup', to_node: 'order_status', label: 'Found', condition: 'Order exists' },
    { from_node: 'order_lookup', to_node: 'fallback', label: 'Not found', condition: 'Invalid order ID' },
    { from_node: 'return_check', to_node: 'return_process', label: 'Eligible', condition: 'Within return window' },
    { from_node: 'return_check', to_node: 'escalate', label: 'Complex case', condition: 'Needs human review' },
    { from_node: 'product_search', to_node: 'product_results', label: 'Results found', condition: 'Products available' },
    { from_node: 'return_process', to_node: 'end', label: 'Complete', condition: 'Return confirmed' },
    { from_node: 'fallback', to_node: 'escalate', label: '3 failures', condition: 'Retry count >= 3' },
    { from_node: 'escalate', to_node: 'end', label: 'Transferred', condition: 'Agent connected' },
  ],
}

const SAMPLE_MOCKUP: MockupData = {
  message: 'Interactive preview of HelperBot Pro showing sample conversations and recommended UI configuration.',
  sample_conversations: [
    {
      title: 'Order Tracking',
      scenario: 'A customer wants to check the status of their recent order.',
      messages: [
        { sender: 'bot', text: 'Hello! Welcome to HelperBot Pro. How can I assist you today?', quick_replies: ['Track my order', 'Return an item', 'Browse products'] },
        { sender: 'user', text: 'Track my order' },
        { sender: 'bot', text: 'Sure! Please provide your order number and I will look that up for you right away.' },
        { sender: 'user', text: 'ORD-2024-78542' },
        { sender: 'bot', text: 'Your order ORD-2024-78542 is currently in transit. Estimated delivery: March 15, 2025. The package shipped via FedEx with tracking number FX-9876543210.' },
        { sender: 'bot', text: 'Is there anything else I can help you with?', quick_replies: ['Track another order', 'Contact support', 'No, thanks'] },
      ],
    },
    {
      title: 'Return Flow',
      scenario: 'A customer wants to return a product they purchased.',
      messages: [
        { sender: 'bot', text: 'Hello! How can I help you today?', quick_replies: ['Track my order', 'Return an item', 'Browse products'] },
        { sender: 'user', text: 'I want to return an item' },
        { sender: 'bot', text: 'I can help with that. Please share the order number for the item you would like to return.' },
        { sender: 'user', text: 'ORD-2024-76210' },
        { sender: 'bot', text: 'I found your order. You purchased a Wireless Bluetooth Speaker on Feb 28. This item is eligible for return within our 30-day window. Would you like to proceed?', quick_replies: ['Yes, start return', 'No, keep item'] },
        { sender: 'user', text: 'Yes, start return' },
        { sender: 'bot', text: 'Your return has been initiated. A prepaid shipping label has been sent to your email. Please ship the item within 7 business days. Refund will be processed within 3-5 business days after we receive it.' },
      ],
    },
  ],
  ui_recommendations: {
    widget_position: 'Bottom-right corner with 20px margin',
    widget_size: '380px wide, 520px tall (desktop), full-screen (mobile)',
    primary_color: '#10B981 (Emerald Green)',
    avatar_style: 'Rounded icon with gradient background, friendly robot illustration',
    chat_bubble_style: 'Rounded corners (12px), bot messages left-aligned with subtle background, user messages right-aligned with primary color',
    mobile_behavior: 'Full-screen overlay with slide-up animation, persistent header with close button',
  },
  tone_examples: [
    { scenario: 'Greeting', example_message: 'Hey there! Welcome to our store. I am here to help you with orders, returns, or finding the perfect product.' },
    { scenario: 'Error handling', example_message: 'Oops, I could not find that order number. Could you double-check and try again? Make sure it starts with ORD-.' },
    { scenario: 'Escalation', example_message: 'This seems like something that needs a personal touch. Let me connect you with one of our support specialists who can help right away.' },
    { scenario: 'Farewell', example_message: 'Glad I could help! If you need anything else, I am always here. Have a wonderful day!' },
  ],
}

const SAMPLE_CHAT: ChatMessage[] = [
  { sender: 'bot', text: 'Welcome to ChatBot Journey Builder! I will help you design your chatbot step by step. Let us start -- what is the primary purpose of your chatbot?', timestamp: Date.now() - 60000 },
  { sender: 'user', text: 'I want to build a customer support bot for my e-commerce store. It should handle order inquiries, returns, and product recommendations.', timestamp: Date.now() - 55000 },
  { sender: 'bot', text: 'Great choice! An e-commerce support bot can significantly reduce support tickets. Who is your target audience? Tell me about your typical customers.', timestamp: Date.now() - 50000 },
  { sender: 'user', text: 'Our customers are mostly online shoppers aged 18-55, primarily using mobile devices. They expect fast and conversational support.', timestamp: Date.now() - 45000 },
  { sender: 'bot', text: 'Perfect, mobile-first is key for e-commerce. Now, what integrations does your bot need? For example, payment systems, CRMs, or shipping APIs.', timestamp: Date.now() - 40000 },
]

// ============================================================
// HELPER COMPONENTS & FUNCTIONS
// ============================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getNodeColor(nodeType: string): string {
  switch (nodeType) {
    case 'start': return 'border-emerald-500/60 bg-emerald-500/10'
    case 'message': return 'border-teal-400/60 bg-teal-400/10'
    case 'decision': return 'border-amber-400/60 bg-amber-400/10'
    case 'action': return 'border-purple-400/60 bg-purple-400/10'
    case 'integration': return 'border-cyan-400/60 bg-cyan-400/10'
    case 'escalation': return 'border-orange-400/60 bg-orange-400/10'
    case 'fallback': return 'border-red-400/60 bg-red-400/10'
    case 'end': return 'border-emerald-500/60 bg-emerald-500/10'
    default: return 'border-border bg-card'
  }
}

function getNodeDotColor(nodeType: string): string {
  switch (nodeType) {
    case 'start': return 'bg-emerald-400'
    case 'message': return 'bg-teal-400'
    case 'decision': return 'bg-amber-400'
    case 'action': return 'bg-purple-400'
    case 'integration': return 'bg-cyan-400'
    case 'escalation': return 'bg-orange-400'
    case 'fallback': return 'bg-red-400'
    case 'end': return 'bg-emerald-400'
    default: return 'bg-muted-foreground'
  }
}

function getNodeIcon(nodeType: string) {
  switch (nodeType) {
    case 'start': return <FiZap className="w-4 h-4 text-emerald-400" />
    case 'message': return <FiMessageSquare className="w-4 h-4 text-teal-400" />
    case 'decision': return <FiGitBranch className="w-4 h-4 text-amber-400" />
    case 'action': return <FiActivity className="w-4 h-4 text-purple-400" />
    case 'integration': return <FiLink className="w-4 h-4 text-cyan-400" />
    case 'escalation': return <FiAlertTriangle className="w-4 h-4 text-orange-400" />
    case 'fallback': return <FiShield className="w-4 h-4 text-red-400" />
    case 'end': return <FiCheckCircle className="w-4 h-4 text-emerald-400" />
    default: return <FiCircle className="w-4 h-4 text-muted-foreground" />
  }
}

// ============================================================
// SECTION COMPONENTS
// ============================================================

function TopNav({
  currentStage,
  setStage,
}: {
  currentStage: Stage
  setStage: (s: Stage) => void
}) {
  const currentIdx = STAGES.findIndex((s) => s.key === currentStage)
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <FiMessageSquare className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="font-semibold tracking-tight text-foreground hidden sm:inline">ChatBot Journey Builder</span>
        </div>
        <div className="flex items-center gap-1">
          {STAGES.map((s, i) => {
            const isActive = s.key === currentStage
            const isPast = i < currentIdx
            const isFuture = i > currentIdx
            return (
              <React.Fragment key={s.key}>
                {i > 0 && (
                  <div className={cn('w-4 md:w-8 h-px', isPast ? 'bg-emerald-500' : 'bg-border')} />
                )}
                <button
                  onClick={() => {
                    if (isPast) setStage(s.key)
                  }}
                  disabled={isFuture}
                  className={cn(
                    'flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-all duration-200',
                    isActive && 'bg-emerald-500/20 text-emerald-400',
                    isPast && 'text-emerald-400/70 hover:bg-emerald-500/10 cursor-pointer',
                    isFuture && 'text-muted-foreground/50 cursor-not-allowed'
                  )}
                >
                  <span className={cn(
                    'w-5 h-5 rounded-full flex items-center justify-center text-[10px] border',
                    isActive && 'border-emerald-500 bg-emerald-500/20 text-emerald-400',
                    isPast && 'border-emerald-500 bg-emerald-500 text-background',
                    isFuture && 'border-border text-muted-foreground/50'
                  )}>
                    {isPast ? <FiCheck className="w-3 h-3" /> : i + 1}
                  </span>
                  <span className="hidden md:inline">{s.label}</span>
                </button>
              </React.Fragment>
            )
          })}
        </div>
        <div className="w-24" />
      </div>
    </nav>
  )
}

function LandingSection({ onStart }: { onStart: () => void }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={cn('absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-emerald-500/5 blur-3xl transition-all duration-1000', mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-75')} />
        <div className={cn('absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-teal-500/5 blur-3xl transition-all duration-1000 delay-300', mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-75')} />
      </div>

      <div className={cn('relative z-10 text-center max-w-3xl transition-all duration-700', mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8')}>
        <Badge variant="secondary" className="mb-6 px-4 py-1.5 text-xs font-medium bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
          AI-Powered Chatbot Design
        </Badge>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground mb-6 leading-tight">
          Build Your Chatbot
          <br />
          <span className="text-emerald-400">Journey</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
          Describe your chatbot vision in a guided conversation. We will generate a complete workflow,
          interactive preview, and exportable blueprint -- all powered by AI.
        </p>
        <Button
          onClick={onStart}
          className="px-8 py-6 text-base font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/30"
        >
          Start Your Chatbot Journey
          <FiArrowRight className="ml-2 w-5 h-5" />
        </Button>
      </div>

      {/* 3-step process */}
      <div className={cn('relative z-10 mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full transition-all duration-700 delay-300', mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8')}>
        {[
          { icon: FiMessageSquare, title: 'Describe', desc: 'Tell us about your chatbot through a guided AI conversation' },
          { icon: FiGitBranch, title: 'Visualize', desc: 'See your conversation flows as an interactive workflow diagram' },
          { icon: FiEye, title: 'Preview', desc: 'Experience your chatbot with realistic mockup conversations' },
        ].map((step, i) => (
          <Card key={i} className="bg-card/50 border-border/50 backdrop-blur-sm">
            <CardContent className="pt-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                <step.icon className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

function ChatSection({
  messages,
  onSendMessage,
  isLoading,
  topicsCovered,
  isComplete,
  onComplete,
  error,
}: {
  messages: ChatMessage[]
  onSendMessage: (msg: string) => void
  isLoading: boolean
  topicsCovered: string[]
  isComplete: boolean
  onComplete: () => void
  error: string | null
}) {
  const [inputValue, setInputValue] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  const handleSend = () => {
    const trimmed = inputValue.trim()
    if (!trimmed || isLoading) return
    onSendMessage(trimmed)
    setInputValue('')
  }

  const isTopicCovered = (topicKey: string) => {
    if (!Array.isArray(topicsCovered)) return false
    const lowerTopics = topicsCovered.map((t) => t.toLowerCase())
    return lowerTopics.some((t) => t.includes(topicKey) || topicKey.includes(t))
  }

  const coveredCount = TOPICS.filter((t) => isTopicCovered(t.key)).length

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-6 h-[calc(100vh-6rem)]">
        {/* Progress sidebar */}
        <Card className="lg:w-64 shrink-0 bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">Progress</CardTitle>
            <Progress value={(coveredCount / TOPICS.length) * 100} className="h-1.5 mt-2" />
            <p className="text-xs text-muted-foreground mt-1">{coveredCount} of {TOPICS.length} topics</p>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {TOPICS.map((topic) => {
                const covered = isTopicCovered(topic.key)
                return (
                  <div key={topic.key} className={cn('flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors', covered ? 'bg-emerald-500/10 text-emerald-400' : 'text-muted-foreground')}>
                    {covered ? (
                      <FiCheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <FiCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{topic.label}</span>
                  </div>
                )
              })}
            </div>
            {isComplete && (
              <Button
                onClick={onComplete}
                className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 text-white font-medium text-sm"
              >
                Complete & Review
                <FiArrowRight className="ml-1 w-4 h-4" />
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Chat area */}
        <Card className="flex-1 flex flex-col bg-card border-border overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <FiMessageSquare className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold">Requirements Interview</CardTitle>
                <CardDescription className="text-xs">Tell me about your chatbot vision</CardDescription>
              </div>
            </div>
          </CardHeader>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={cn('flex gap-3', msg.sender === 'user' ? 'justify-end' : 'justify-start')}>
                {msg.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                    <FiMessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                )}
                <div className={cn(
                  'max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
                  msg.sender === 'user'
                    ? 'bg-emerald-500/20 text-foreground rounded-br-md'
                    : 'bg-secondary text-foreground rounded-bl-md'
                )}>
                  {renderMarkdown(msg.text)}
                </div>
                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                    <FiUser className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <FiMessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="bg-secondary px-4 py-3 rounded-2xl rounded-bl-md">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-emerald-400/60 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-emerald-400/60 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                    <div className="w-2 h-2 bg-emerald-400/60 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                  </div>
                </div>
              </div>
            )}
            {error && (
              <div className="flex justify-center">
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2 rounded-xl text-sm flex items-center gap-2">
                  <FiXCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border">
            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                placeholder="Describe your chatbot requirements..."
                disabled={isLoading}
                className="flex-1 bg-secondary border-border text-foreground placeholder:text-muted-foreground rounded-xl"
              />
              <Button
                onClick={handleSend}
                disabled={isLoading || !inputValue.trim()}
                className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl px-4"
              >
                <FiSend className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

function SummarySection({
  summary,
  onGenerateWorkflow,
  isLoading,
}: {
  summary: RequirementsSummary
  onGenerateWorkflow: () => void
  isLoading: boolean
}) {
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({})

  const toggleCard = (key: string) => {
    setExpandedCards((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const sections = [
    {
      key: 'flows',
      title: 'Conversation Flows',
      icon: FiGitBranch,
      items: Array.isArray(summary?.conversation_flows) ? summary.conversation_flows : [],
    },
    {
      key: 'integrations',
      title: 'Integrations',
      icon: FiLink,
      items: Array.isArray(summary?.integrations) ? summary.integrations : [],
    },
    {
      key: 'escalation',
      title: 'Escalation Rules',
      icon: FiAlertTriangle,
      items: Array.isArray(summary?.escalation_rules) ? summary.escalation_rules : [],
    },
    {
      key: 'edge_cases',
      title: 'Edge Cases',
      icon: FiShield,
      items: Array.isArray(summary?.edge_cases) ? summary.edge_cases : [],
    },
    {
      key: 'metrics',
      title: 'Success Metrics',
      icon: FiTrendingUp,
      items: Array.isArray(summary?.success_metrics) ? summary.success_metrics : [],
    },
  ]

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-4 bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
            Requirements Captured
          </Badge>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground mb-2">
            {summary?.chatbot_name ?? 'Your Chatbot'} -- Blueprint
          </h2>
          <p className="text-muted-foreground text-sm">Review your requirements before generating the workflow</p>
        </div>

        {/* Overview card */}
        <Card className="bg-card border-border mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">Chatbot Name</Label>
                <p className="text-foreground font-semibold mt-1">{summary?.chatbot_name ?? 'Unnamed'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">Target Audience</Label>
                <p className="text-foreground text-sm mt-1">{summary?.target_audience ?? 'Not specified'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">Tone</Label>
                <p className="text-foreground text-sm mt-1">{summary?.tone ?? 'Not specified'}</p>
              </div>
            </div>
            <Separator className="my-4 bg-border" />
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">Purpose</Label>
              <p className="text-foreground text-sm mt-1 leading-relaxed">{summary?.purpose ?? 'Not specified'}</p>
            </div>
          </CardContent>
        </Card>

        {/* Detail cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {sections.map((section) => {
            const expanded = expandedCards[section.key] ?? true
            return (
              <Card key={section.key} className="bg-card border-border">
                <CardHeader className="pb-2 cursor-pointer" onClick={() => toggleCard(section.key)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <section.icon className="w-4 h-4 text-emerald-400" />
                      <CardTitle className="text-sm font-semibold">{section.title}</CardTitle>
                      <Badge variant="secondary" className="text-[10px] bg-secondary">{section.items.length}</Badge>
                    </div>
                    {expanded ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </div>
                </CardHeader>
                {expanded && (
                  <CardContent className="pt-0">
                    {section.items.length > 0 ? (
                      <ul className="space-y-1.5">
                        {section.items.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-foreground">
                            <FiChevronRight className="w-3 h-3 text-emerald-400 mt-1 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">No items captured</p>
                    )}
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>

        <div className="text-center">
          <Button
            onClick={onGenerateWorkflow}
            disabled={isLoading}
            className="px-8 py-5 text-base font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300"
          >
            {isLoading ? (
              <>
                <FiLoader className="mr-2 w-5 h-5 animate-spin" />
                Generating Workflow...
              </>
            ) : (
              <>
                Generate Workflow
                <FiArrowRight className="ml-2 w-5 h-5" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

function WorkflowSection({
  workflowData,
  onGenerateMockup,
  isLoading,
}: {
  workflowData: WorkflowData
  onGenerateMockup: () => void
  isLoading: boolean
}) {
  const nodes = Array.isArray(workflowData?.nodes) ? workflowData.nodes : []
  const edges = Array.isArray(workflowData?.edges) ? workflowData.edges : []
  const [selectedNode, setSelectedNode] = useState<string | null>(null)

  // Group nodes by type for the legend
  const nodeTypes = useMemo(() => {
    const types = new Set(nodes.map((n) => n.node_type))
    return Array.from(types)
  }, [nodes])

  // Find edges for a given node
  const getNodeEdges = (nodeId: string) => {
    return edges.filter((e) => e.from_node === nodeId || e.to_node === nodeId)
  }

  // Build levels for the diagram
  const levels = useMemo(() => {
    if (nodes.length === 0) return []
    const visited = new Set<string>()
    const result: WorkflowNode[][] = []
    const startNodes = nodes.filter((n) => n.node_type === 'start')
    if (startNodes.length === 0 && nodes.length > 0) {
      startNodes.push(nodes[0])
    }
    let currentLevel = startNodes
    while (currentLevel.length > 0 && result.length < 20) {
      result.push(currentLevel)
      currentLevel.forEach((n) => visited.add(n.id))
      const nextIds = new Set<string>()
      currentLevel.forEach((n) => {
        edges
          .filter((e) => e.from_node === n.id)
          .forEach((e) => {
            if (!visited.has(e.to_node)) {
              nextIds.add(e.to_node)
            }
          })
      })
      currentLevel = nodes.filter((n) => nextIds.has(n.id))
    }
    // Add any unvisited nodes
    const remaining = nodes.filter((n) => !visited.has(n.id))
    if (remaining.length > 0) {
      result.push(remaining)
    }
    return result
  }, [nodes, edges])

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-4 bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
            Workflow Generated
          </Badge>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground mb-2">
            {workflowData?.workflow_title ?? 'Chatbot Workflow'}
          </h2>
          {workflowData?.message && (
            <p className="text-muted-foreground text-sm max-w-2xl mx-auto">{workflowData.message}</p>
          )}
        </div>

        {/* Legend */}
        <Card className="bg-card border-border mb-6">
          <CardContent className="py-3">
            <div className="flex flex-wrap items-center gap-4 justify-center">
              {nodeTypes.map((type) => (
                <div key={type} className="flex items-center gap-1.5 text-xs">
                  <div className={cn('w-3 h-3 rounded-full', getNodeDotColor(type))} />
                  <span className="text-muted-foreground capitalize">{type}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Workflow diagram */}
        <Card className="bg-card border-border mb-6 overflow-hidden">
          <CardContent className="p-6">
            <div className="space-y-2">
              {levels.map((level, levelIdx) => (
                <React.Fragment key={levelIdx}>
                  <div className="flex flex-wrap justify-center gap-4">
                    {level.map((node) => {
                      const isSelected = selectedNode === node.id
                      const nodeEdges = getNodeEdges(node.id)
                      return (
                        <div
                          key={node.id}
                          onClick={() => setSelectedNode(isSelected ? null : node.id)}
                          className={cn(
                            'relative px-4 py-3 rounded-xl border-2 cursor-pointer transition-all duration-200 min-w-[180px] max-w-[260px]',
                            getNodeColor(node.node_type),
                            isSelected && 'ring-2 ring-emerald-400/50 scale-105'
                          )}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {getNodeIcon(node.node_type)}
                            <span className="font-semibold text-sm text-foreground">{node.label}</span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{node.description}</p>
                          <Badge variant="outline" className="mt-2 text-[10px] capitalize">{node.node_type}</Badge>

                          {isSelected && nodeEdges.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-border/50 space-y-1.5">
                              {nodeEdges.map((edge, eIdx) => (
                                <div key={eIdx} className="text-[11px] flex items-start gap-1.5">
                                  <FiArrowRight className="w-3 h-3 text-emerald-400 mt-0.5 shrink-0" />
                                  <span className="text-muted-foreground">
                                    <span className="text-foreground font-medium">{edge.label}</span>
                                    {edge.condition ? ` (${edge.condition})` : ''}
                                    {edge.from_node === node.id ? ` -> ${nodes.find((n) => n.id === edge.to_node)?.label ?? edge.to_node}` : ` <- ${nodes.find((n) => n.id === edge.from_node)?.label ?? edge.from_node}`}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                  {levelIdx < levels.length - 1 && (
                    <div className="flex justify-center py-1">
                      <div className="flex flex-col items-center">
                        <div className="w-px h-4 bg-emerald-500/40" />
                        <FiArrowDown className="w-4 h-4 text-emerald-500/60" />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Edges table */}
        {edges.length > 0 && (
          <Card className="bg-card border-border mb-8">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FiGitBranch className="w-4 h-4 text-emerald-400" />
                Connections ({edges.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {edges.map((edge, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs bg-secondary/50 px-3 py-2 rounded-lg">
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0">{nodes.find((n) => n.id === edge.from_node)?.label ?? edge.from_node}</Badge>
                    <FiArrowRight className="w-3 h-3 text-emerald-400 shrink-0" />
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0">{nodes.find((n) => n.id === edge.to_node)?.label ?? edge.to_node}</Badge>
                    <span className="text-muted-foreground ml-2 truncate">{edge.label}{edge.condition ? ` -- ${edge.condition}` : ''}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="text-center">
          <Button
            onClick={onGenerateMockup}
            disabled={isLoading}
            className="px-8 py-5 text-base font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300"
          >
            {isLoading ? (
              <>
                <FiLoader className="mr-2 w-5 h-5 animate-spin" />
                Generating Preview...
              </>
            ) : (
              <>
                Generate Mockup Preview
                <FiArrowRight className="ml-2 w-5 h-5" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

function MockupSection({
  mockupData,
  onExport,
}: {
  mockupData: MockupData
  onExport: () => void
}) {
  const conversations = Array.isArray(mockupData?.sample_conversations) ? mockupData.sample_conversations : []
  const toneExamples = Array.isArray(mockupData?.tone_examples) ? mockupData.tone_examples : []
  const uiRec = mockupData?.ui_recommendations
  const [activeConvo, setActiveConvo] = useState(0)

  const currentConvo = conversations[activeConvo]
  const currentMessages = Array.isArray(currentConvo?.messages) ? currentConvo.messages : []

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-4 bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
            Mockup Preview
          </Badge>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground mb-2">
            Interactive Preview
          </h2>
          {mockupData?.message && (
            <p className="text-muted-foreground text-sm max-w-2xl mx-auto">{mockupData.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* LEFT: Chat mockup widget */}
          <div>
            {/* Conversation tabs */}
            {conversations.length > 1 && (
              <div className="flex gap-2 mb-4 flex-wrap">
                {conversations.map((convo, i) => (
                  <Button
                    key={i}
                    variant={activeConvo === i ? 'default' : 'secondary'}
                    size="sm"
                    onClick={() => setActiveConvo(i)}
                    className={cn('text-xs rounded-lg', activeConvo === i && 'bg-emerald-500 text-white hover:bg-emerald-600')}
                  >
                    {convo?.title ?? `Conversation ${i + 1}`}
                  </Button>
                ))}
              </div>
            )}

            {/* Phone frame */}
            <Card className="bg-card border-border overflow-hidden">
              {/* Phone header */}
              <div className="bg-emerald-600 px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <FiMessageSquare className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">{currentConvo?.title ?? 'Chat Preview'}</p>
                  <p className="text-white/70 text-[10px]">Online</p>
                </div>
              </div>

              {/* Scenario */}
              {currentConvo?.scenario && (
                <div className="px-4 py-2 bg-emerald-500/5 border-b border-border">
                  <p className="text-xs text-muted-foreground"><span className="font-medium text-emerald-400">Scenario:</span> {currentConvo.scenario}</p>
                </div>
              )}

              {/* Messages */}
              <ScrollArea className="h-[400px]">
                <div className="p-4 space-y-3">
                  {currentMessages.map((msg, i) => {
                    const isBot = msg.sender === 'bot'
                    const quickReplies = Array.isArray(msg?.quick_replies) ? msg.quick_replies : []
                    return (
                      <div key={i}>
                        <div className={cn('flex gap-2', isBot ? 'justify-start' : 'justify-end')}>
                          {isBot && (
                            <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                              <FiMessageSquare className="w-3 h-3 text-emerald-400" />
                            </div>
                          )}
                          <div className={cn(
                            'max-w-[80%] px-3 py-2 rounded-2xl text-sm',
                            isBot
                              ? 'bg-secondary text-foreground rounded-bl-md'
                              : 'bg-emerald-500 text-white rounded-br-md'
                          )}>
                            {msg?.text ?? ''}
                          </div>
                        </div>
                        {quickReplies.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2 ml-8">
                            {quickReplies.map((reply, ri) => (
                              <span
                                key={ri}
                                className="px-3 py-1 text-xs border border-emerald-500/30 text-emerald-400 rounded-full bg-emerald-500/5 cursor-default"
                              >
                                {reply}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>

              {/* Input mockup */}
              <div className="p-3 border-t border-border flex items-center gap-2">
                <div className="flex-1 bg-secondary rounded-full px-4 py-2 text-xs text-muted-foreground">
                  Type a message...
                </div>
                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                  <FiSend className="w-3.5 h-3.5 text-white" />
                </div>
              </div>
            </Card>
          </div>

          {/* RIGHT: Recommendations & Tone */}
          <div className="space-y-6">
            {/* UI Recommendations */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <FiLayout className="w-4 h-4 text-emerald-400" />
                  UI Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { label: 'Widget Position', value: uiRec?.widget_position, icon: FiMaximize2 },
                    { label: 'Widget Size', value: uiRec?.widget_size, icon: FiMonitor },
                    { label: 'Primary Color', value: uiRec?.primary_color, icon: FiCircle },
                    { label: 'Avatar Style', value: uiRec?.avatar_style, icon: FiUser },
                    { label: 'Bubble Style', value: uiRec?.chat_bubble_style, icon: FiMessageSquare },
                    { label: 'Mobile Behavior', value: uiRec?.mobile_behavior, icon: FiSmartphone },
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-3 bg-secondary/50 px-3 py-2.5 rounded-lg">
                      <item.icon className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">{item.label}</p>
                        <p className="text-sm text-foreground mt-0.5">{item.value ?? 'Not specified'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Tone Examples */}
            {toneExamples.length > 0 && (
              <Card className="bg-card border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <FiSmile className="w-4 h-4 text-emerald-400" />
                    Tone Examples
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {toneExamples.map((example, i) => (
                      <div key={i} className="bg-secondary/50 px-3 py-2.5 rounded-lg">
                        <Badge variant="outline" className="text-[10px] mb-1.5">{example?.scenario ?? 'Scenario'}</Badge>
                        <p className="text-sm text-foreground italic leading-relaxed">&quot;{example?.example_message ?? ''}&quot;</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="text-center mt-8">
          <Button
            onClick={onExport}
            className="px-8 py-5 text-base font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300"
          >
            <FiDownload className="mr-2 w-5 h-5" />
            Download Blueprint
          </Button>
        </div>
      </div>
    </div>
  )
}

function ExportSection({
  requirements,
  workflowData,
  mockupData,
  chatbotName,
}: {
  requirements: RequirementsSummary
  workflowData: WorkflowData
  mockupData: MockupData
  chatbotName: string
}) {
  const [downloaded, setDownloaded] = useState(false)

  const handleDownload = useCallback(() => {
    const blueprint = {
      export_info: {
        tool: 'ChatBot Journey Builder',
        exported_at: new Date().toISOString(),
        version: '1.0',
      },
      requirements,
      workflow: workflowData,
      mockup: mockupData,
    }
    const blob = new Blob([JSON.stringify(blueprint, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(chatbotName || 'chatbot').replace(/\s+/g, '_').toLowerCase()}_blueprint.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setDownloaded(true)
  }, [requirements, workflowData, mockupData, chatbotName])

  return (
    <div className="min-h-screen pt-20 pb-8 px-4 flex items-center justify-center">
      <div className="max-w-lg w-full text-center">
        <div className={cn('w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center', downloaded ? 'bg-emerald-500/20' : 'bg-card border border-border')}>
          {downloaded ? (
            <FiCheckCircle className="w-10 h-10 text-emerald-400" />
          ) : (
            <FiDownload className="w-10 h-10 text-muted-foreground" />
          )}
        </div>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground mb-3">
          {downloaded ? 'Blueprint Exported!' : 'Export Your Blueprint'}
        </h2>
        <p className="text-muted-foreground text-sm mb-8 max-w-md mx-auto">
          {downloaded
            ? `Your ${chatbotName || 'chatbot'} blueprint has been downloaded as JSON. Use it to implement your chatbot with any framework or platform.`
            : 'Download the complete chatbot blueprint including requirements, workflow, and mockup data as a JSON file.'}
        </p>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <Card className="bg-card border-border">
            <CardContent className="py-4 text-center">
              <FiTarget className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
              <p className="text-lg font-bold text-foreground">{(Array.isArray(requirements?.conversation_flows) ? requirements.conversation_flows.length : 0)}</p>
              <p className="text-[10px] text-muted-foreground">Flows</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="py-4 text-center">
              <FiBox className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
              <p className="text-lg font-bold text-foreground">{(Array.isArray(workflowData?.nodes) ? workflowData.nodes.length : 0)}</p>
              <p className="text-[10px] text-muted-foreground">Nodes</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="py-4 text-center">
              <FiMessageSquare className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
              <p className="text-lg font-bold text-foreground">{(Array.isArray(mockupData?.sample_conversations) ? mockupData.sample_conversations.length : 0)}</p>
              <p className="text-[10px] text-muted-foreground">Conversations</p>
            </CardContent>
          </Card>
        </div>

        <Button
          onClick={handleDownload}
          className="px-8 py-5 text-base font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 transition-all duration-300"
        >
          {downloaded ? (
            <>
              <FiRefreshCw className="mr-2 w-5 h-5" />
              Download Again
            </>
          ) : (
            <>
              <FiDownload className="mr-2 w-5 h-5" />
              Download Blueprint JSON
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

function AgentStatusBar({
  activeAgentId,
}: {
  activeAgentId: string | null
}) {
  const agents = [
    { id: REQUIREMENTS_AGENT_ID, name: 'Requirements Capture', purpose: 'Guided interview for chatbot requirements' },
    { id: WORKFLOW_AGENT_ID, name: 'Workflow Generator', purpose: 'Creates visual conversation workflow' },
    { id: MOCKUP_AGENT_ID, name: 'Mockup Preview', purpose: 'Generates interactive chat previews' },
  ]

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-semibold flex items-center gap-2 text-muted-foreground">
          <FiActivity className="w-3.5 h-3.5 text-emerald-400" />
          AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-1.5">
          {agents.map((agent) => {
            const isActive = activeAgentId === agent.id
            return (
              <div key={agent.id} className={cn('flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all', isActive && 'bg-emerald-500/10')}>
                <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', isActive ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/30')} />
                <div className="min-w-0 flex-1">
                  <p className={cn('font-medium truncate', isActive ? 'text-emerald-400' : 'text-foreground')}>{agent.name}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
                </div>
                {isActive && <FiLoader className="w-3 h-3 text-emerald-400 animate-spin shrink-0" />}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// ERROR BOUNDARY
// ============================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function Page() {
  // State
  const [currentStage, setCurrentStage] = useState<Stage>('landing')
  const [showSample, setShowSample] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [topicsCovered, setTopicsCovered] = useState<string[]>([])
  const [isComplete, setIsComplete] = useState(false)
  const [requirementsSummary, setRequirementsSummary] = useState<RequirementsSummary>({})
  const [workflowData, setWorkflowData] = useState<WorkflowData>({})
  const [mockupData, setMockupData] = useState<MockupData>({})
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string>('')

  // Initialize session ID
  useEffect(() => {
    setSessionId(generateUUID())
  }, [])

  // Data to display (sample or real)
  const displayMessages = showSample ? SAMPLE_CHAT : chatMessages
  const displaySummary = showSample ? SAMPLE_REQUIREMENTS : requirementsSummary
  const displayWorkflow = showSample ? SAMPLE_WORKFLOW : workflowData
  const displayMockup = showSample ? SAMPLE_MOCKUP : mockupData

  // Send initial bot message when entering chat
  useEffect(() => {
    if (currentStage === 'chat' && chatMessages.length === 0 && !showSample) {
      sendChatMessage('Hi, I want to build a chatbot. Let us start the requirements capture process.', true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStage])

  const sendChatMessage = useCallback(async (message: string, isInitial?: boolean) => {
    if (!isInitial) {
      setChatMessages((prev) => [...prev, { sender: 'user', text: message, timestamp: Date.now() }])
    }
    setIsLoading(true)
    setError(null)
    setActiveAgentId(REQUIREMENTS_AGENT_ID)

    try {
      const result = await callAIAgent(message, REQUIREMENTS_AGENT_ID, { session_id: sessionId })
      if (result.success) {
        const data = result?.response?.result
        const botMessage = data?.message ?? result?.response?.message ?? 'I received your message. Could you tell me more?'
        setChatMessages((prev) => [...prev, { sender: 'bot', text: botMessage, timestamp: Date.now() }])

        if (Array.isArray(data?.topics_covered)) {
          setTopicsCovered(data.topics_covered)
        }
        if (data?.is_complete === true) {
          setIsComplete(true)
        }
        if (data?.requirements_summary) {
          setRequirementsSummary(data.requirements_summary)
        }
      } else {
        setError(result?.error ?? 'Failed to get response from agent')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [sessionId])

  const handleGenerateWorkflow = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setActiveAgentId(WORKFLOW_AGENT_ID)
    const summaryToSend = showSample ? SAMPLE_REQUIREMENTS : requirementsSummary
    const message = `Generate a workflow for the following chatbot requirements: ${JSON.stringify(summaryToSend)}`

    try {
      const result = await callAIAgent(message, WORKFLOW_AGENT_ID, { session_id: sessionId })
      if (result.success) {
        const data = result?.response?.result
        setWorkflowData({
          message: data?.message ?? '',
          workflow_title: data?.workflow_title ?? 'Chatbot Workflow',
          nodes: Array.isArray(data?.nodes) ? data.nodes : [],
          edges: Array.isArray(data?.edges) ? data.edges : [],
        })
        setCurrentStage('workflow')
      } else {
        setError(result?.error ?? 'Failed to generate workflow')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [requirementsSummary, sessionId, showSample])

  const handleGenerateMockup = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setActiveAgentId(MOCKUP_AGENT_ID)
    const summaryToSend = showSample ? SAMPLE_REQUIREMENTS : requirementsSummary
    const workflowToSend = showSample ? SAMPLE_WORKFLOW : workflowData
    const message = `Generate a mockup preview for a chatbot with these requirements: ${JSON.stringify(summaryToSend)} and this workflow: ${JSON.stringify(workflowToSend)}`

    try {
      const result = await callAIAgent(message, MOCKUP_AGENT_ID, { session_id: sessionId })
      if (result.success) {
        const data = result?.response?.result
        setMockupData({
          message: data?.message ?? '',
          sample_conversations: Array.isArray(data?.sample_conversations) ? data.sample_conversations : [],
          ui_recommendations: data?.ui_recommendations ?? {},
          tone_examples: Array.isArray(data?.tone_examples) ? data.tone_examples : [],
        })
        setCurrentStage('mockup')
      } else {
        setError(result?.error ?? 'Failed to generate mockup')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [requirementsSummary, workflowData, sessionId, showSample])

  const handleExport = useCallback(() => {
    setCurrentStage('export')
  }, [])

  const handleStartChat = useCallback(() => {
    setCurrentStage('chat')
  }, [])

  const handleCompleteChat = useCallback(() => {
    setCurrentStage('summary')
  }, [])

  // When sample toggle turns on, pre-populate everything
  useEffect(() => {
    if (showSample) {
      setTopicsCovered(['purpose', 'audience', 'flows', 'integrations', 'tone', 'escalation', 'edge_cases'])
      setIsComplete(true)
    }
  }, [showSample])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        <TopNav currentStage={currentStage} setStage={setCurrentStage} />

        {/* Sample Data Toggle */}
        <div className="fixed top-16 right-4 z-40">
          <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 shadow-lg">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch
              id="sample-toggle"
              checked={showSample}
              onCheckedChange={(checked: boolean) => setShowSample(checked)}
            />
          </div>
        </div>

        {/* Error banner */}
        {error && currentStage !== 'chat' && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2 rounded-xl text-sm flex items-center gap-2 shadow-lg">
            <FiXCircle className="w-4 h-4 shrink-0" />
            {error}
            <button onClick={() => setError(null)} className="ml-2 text-red-400 hover:text-red-300">
              <FiXCircle className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Stages */}
        {currentStage === 'landing' && (
          <LandingSection onStart={handleStartChat} />
        )}

        {currentStage === 'chat' && (
          <ChatSection
            messages={displayMessages}
            onSendMessage={sendChatMessage}
            isLoading={isLoading}
            topicsCovered={topicsCovered}
            isComplete={isComplete || showSample}
            onComplete={handleCompleteChat}
            error={error}
          />
        )}

        {currentStage === 'summary' && (
          <SummarySection
            summary={displaySummary}
            onGenerateWorkflow={showSample ? () => setCurrentStage('workflow') : handleGenerateWorkflow}
            isLoading={isLoading}
          />
        )}

        {currentStage === 'workflow' && (
          <WorkflowSection
            workflowData={displayWorkflow}
            onGenerateMockup={showSample ? () => setCurrentStage('mockup') : handleGenerateMockup}
            isLoading={isLoading}
          />
        )}

        {currentStage === 'mockup' && (
          <MockupSection
            mockupData={displayMockup}
            onExport={handleExport}
          />
        )}

        {currentStage === 'export' && (
          <ExportSection
            requirements={displaySummary}
            workflowData={displayWorkflow}
            mockupData={displayMockup}
            chatbotName={displaySummary?.chatbot_name ?? 'chatbot'}
          />
        )}

        {/* Agent Status Footer */}
        <div className="fixed bottom-4 left-4 z-40 w-64 hidden lg:block">
          <AgentStatusBar activeAgentId={activeAgentId} />
        </div>
      </div>
    </ErrorBoundary>
  )
}
