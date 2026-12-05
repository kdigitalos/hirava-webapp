"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { PaperclipIcon } from "lucide-react"
import styles from "./analytics.module.css"

interface Message {
  id: number
  text: string
  isUser: boolean
  timestamp: Date
}

// The analytics assistant is not connected to an AI or to the data yet, so it says so instead of inventing answers.
const notConnected = "The analytics assistant isn't connected yet, so it can't answer questions. The charts and tables on this page show your live recruitment data."

const ChatBot = () => {
  const [messages, setMessages] = useState<Message[]>(() => [{ id: 1, text: notConnected, isUser: false, timestamp: new Date() }])
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now(),
      text: inputValue,
      isUser: true,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue("")
    setIsTyping(true)

    setMessages((prev) => [...prev, { id: Date.now() + 1, text: notConnected, isUser: false, timestamp: new Date() }])
    setIsTyping(false)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
  }

  return (
    // Prototype chat window (new screens/analytics.html #chat); same canned replies and send behaviour.
    <div className={styles.chat} role="dialog" aria-label="AI Assistant">
      <div className={styles.hd}>
        <span className={styles.av}>AI</span>
        <div><b>AI Assistant</b><small>Online</small></div>
      </div>
      <div className={styles.bd}>
        {messages.map((message) => (
          <div key={message.id} className={message.isUser ? styles.m2 : styles.m1}>{message.text}</div>
        ))}
        {isTyping && <div className={styles.m1}><span className={styles.dots}><i /><i /><i /></span></div>}
        <div ref={messagesEndRef} />
      </div>
      <div className={styles.ft}>
        <button type="button" disabled className={styles.icon} title="Attach" aria-label="Attach"><PaperclipIcon size={16} /></button>
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask me anything..."
          disabled={isTyping}
        />
        <button type="button" className={styles.send} onClick={handleSendMessage} disabled={!inputValue.trim() || isTyping}>Send</button>
      </div>
    </div>
  )
}

export default ChatBot
