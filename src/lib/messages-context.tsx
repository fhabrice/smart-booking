"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { ChatMessage } from "./types"
import { api } from "./api"
import { useAdmin } from "./admin-context"
import { useUserAuth } from "./user-auth-context"

type MessagesContextType = {
  messages: ChatMessage[]
  mounted: boolean
  dataError: string | null
  sendMessage: (data: Omit<ChatMessage, "id" | "createdAt">) => Promise<ChatMessage>
  getThreadMessages: (threadId: string) => ChatMessage[]
  getProviderAdminThread: (providerId: string) => ChatMessage[]
  getClientProviderThread: (providerName: string, serviceId?: string) => ChatMessage[]
  getAllAdminThreads: () => Array<{ threadId: string; providerName: string; lastMessage: ChatMessage; count: number }>
  markThreadRead: (threadId: string, asRole?: "client" | "provider" | "admin") => Promise<void>
  reload: () => Promise<void>
}

const MessagesContext = createContext<MessagesContextType | undefined>(undefined)

export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useUserAuth()
  const { isAdmin } = useAdmin()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [mounted, setMounted] = useState(false)
  const [dataError, setDataError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (isAdmin) {
      setMessages(await api.get<ChatMessage[]>("/api/messages?scope=admin"))
    } else if (user?.id) {
      setMessages(await api.get<ChatMessage[]>("/api/messages"))
    } else {
      setMessages([])
    }
  }, [isAdmin, user?.id])

  useEffect(() => {
    if (authLoading) return
    let cancelled = false
    ;(async () => {
      setDataError(null)
      try {
        await load()
      } catch (err) {
        if (!cancelled) setDataError(err instanceof Error ? err.message : "Erreur de chargement des messages.")
      } finally {
        if (!cancelled) setMounted(true)
      }
    })()
    return () => { cancelled = true }
  }, [authLoading, load])

  const sendMessage = useCallback(async (data: Omit<ChatMessage, "id" | "createdAt">): Promise<ChatMessage> => {
    const message = await api.post<ChatMessage>("/api/messages", data)
    setMessages((previous) => [...previous.filter((item) => item.id !== message.id), message]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)))
    return message
  }, [])

  const getThreadMessages = useCallback((threadId: string): ChatMessage[] => {
    return messages.filter((message) => message.threadId === threadId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }, [messages])

  const getProviderAdminThread = useCallback((providerId: string): ChatMessage[] => {
    if (!providerId) return []
    return messages.filter((message) => message.threadId === `admin-${providerId}`)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }, [messages])

  const getClientProviderThread = useCallback((providerName: string, serviceId?: string): ChatMessage[] => {
    const normalized = providerName.toLowerCase()
    const providerMessages = messages.filter((message) => {
      const providerSide = message.fromRole === "provider" ? message.fromName : message.toName
      return message.threadId.startsWith("cp-") &&
        (message.fromRole === "client" || message.fromRole === "provider") &&
        (message.toRole === "client" || message.toRole === "provider") &&
        providerSide.toLowerCase() === normalized
    })
    const relevantThreadIds = new Set(
      providerMessages
        .filter((message) => !serviceId || message.serviceId === serviceId)
        .map((message) => message.threadId)
    )
    return providerMessages.filter((message) => relevantThreadIds.has(message.threadId))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }, [messages])

  const getAllAdminThreads = useCallback(() => {
    const groups = new Map<string, ChatMessage[]>()
    for (const message of messages) {
      if (!message.threadId.startsWith("admin-") || (message.fromRole !== "provider" && message.toRole !== "provider")) continue
      groups.set(message.threadId, [...(groups.get(message.threadId) ?? []), message])
    }
    return Array.from(groups.entries()).map(([threadId, threadMessages]) => {
      const sorted = threadMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      const providerMessage = sorted.find((message) => message.fromRole === "provider" || message.toRole === "provider")!
      const providerName = providerMessage.fromRole === "provider" ? providerMessage.fromName : providerMessage.toName
      return { threadId, providerName, lastMessage: sorted[sorted.length - 1], count: sorted.length }
    }).sort((a, b) => b.lastMessage.createdAt.localeCompare(a.lastMessage.createdAt))
  }, [messages])

  const markThreadRead = useCallback(async (threadId: string, asRole?: "client" | "provider" | "admin") => {
    await api.post("/api/messages/read", { threadId, toRole: asRole })
    setMessages((previous) => previous.map((message) =>
      message.threadId === threadId && (!asRole || message.toRole === asRole) ? { ...message, read: true } : message
    ))
  }, [])

  const value = useMemo(() => ({
    messages,
    mounted,
    dataError,
    sendMessage,
    getThreadMessages,
    getProviderAdminThread,
    getClientProviderThread,
    getAllAdminThreads,
    markThreadRead,
    reload: load,
  }), [messages, mounted, dataError, sendMessage, getThreadMessages, getProviderAdminThread, getClientProviderThread, getAllAdminThreads, markThreadRead, load])

  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>
}

export function useMessages() {
  const context = useContext(MessagesContext)
  if (!context) throw new Error("useMessages must be used within MessagesProvider")
  return context
}
