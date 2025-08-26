import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'

interface Message {
  id: string
  content: string
  isUser: boolean
  timestamp: Date
}

interface ChatResponse {
  message: string
}

interface ChatParams {
  temperature: number
  top_p: number | null
  top_k: number | null
  reasoning_effort: 'high' | 'low' | 'medium' | 'minimal'
}

// Función para llamar al servidor de chat
async function sendMessage({ message, params }: { message: string, params: ChatParams }): Promise<ChatResponse> {
  const requestBody: any = {
    input: message,
    params: {
      temperature: params.temperature,
      reasoning_effort: params.reasoning_effort,
    },
  }

  // Only include top_p or top_k, not both
  if (params.top_p !== null) {
    requestBody.params.top_p = params.top_p
  } else if (params.top_k !== null) {
    requestBody.params.top_k = params.top_k
  }

  const response = await fetch('http://localhost:4000/api/completion', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  })

  if (!response.ok) {
    throw new Error('Error al enviar mensaje')
  }

  const data = await response.json()
  return { message: data.message || data.content || 'Sin respuesta' }
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Array<Message>>([])
  const [inputValue, setInputValue] = useState('')

  // Configuration state
  const [temperature, setTemperature] = useState<number>(0.7)
  const [topP, setTopP] = useState<number | null>(null)
  const [topK, setTopK] = useState<number | null>(null)
  const [reasoningEffort, setReasoningEffort] = useState<'high' | 'low' | 'medium' | 'minimal'>('medium')
  const [showConfig, setShowConfig] = useState<boolean>(false)

  const chatMutation = useMutation({
    mutationFn: ({ message, params }: { message: string, params: ChatParams }) => sendMessage({ message, params }),
    onSuccess: (data) => {
      const botMessage: Message = {
        id: Date.now().toString() + '-bot',
        content: data.message,
        isUser: false,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, botMessage])
    },
    onError: (error) => {
      const errorMessage: Message = {
        id: Date.now().toString() + '-error',
        content: `❌ Error: ${error.message}`,
        isUser: false,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || chatMutation.isPending) return

    // Validate parameters
    if (temperature < 0 || temperature > 2) {
      alert('La temperatura debe estar entre 0 y 2')
      return
    }

    if (topK !== null && (topK < 0 || topK > 20)) {
      alert('Top-K debe estar entre 0 y 20')
      return
    }

    if (topP !== null && (topP < 0 || topP > 1)) {
      alert('Top-P debe estar entre 0 y 1')
      return
    }

    if (topP !== null && topK !== null) {
      alert('Solo se puede usar Top-P o Top-K, no ambos')
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      isUser: true,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])

    // Prepare parameters for the API call
    const params: ChatParams = {
      temperature,
      top_p: topP,
      top_k: topK,
      reasoning_effort: reasoningEffort,
    }

    chatMutation.mutate({ message: inputValue, params })
    setInputValue('')
  }

  const clearChat = () => {
    setMessages([])
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🤖</span>
          <h1 className="text-xl font-semibold text-gray-800">
            Chat Assistant
          </h1>
        </div>
        <button
          onClick={clearChat}
          className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors flex items-center gap-1"
        >
          🗑️ Limpiar
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-20">
            <span className="text-4xl block mb-2">💬</span>
            <p>¡Hola! Escribe un mensaje para comenzar.</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`flex items-start gap-2 max-w-xs md:max-w-md lg:max-w-lg`}
              >
                {!message.isUser && (
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    🤖
                  </div>
                )}
                <div
                  className={`px-4 py-2 rounded-lg ${message.isUser
                    ? 'bg-blue-500 text-white rounded-br-sm'
                    : 'bg-white border border-gray-200 rounded-bl-sm'
                    }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                  <p
                    className={`text-xs mt-1 ${message.isUser ? 'text-blue-100' : 'text-gray-500'
                      }`}
                  >
                    {message.timestamp.toLocaleTimeString()}
                  </p>
                </div>
                {message.isUser && (
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    👤
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {chatMutation.isPending && (
          <div className="flex justify-start">
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                🤖
              </div>
              <div className="bg-white border border-gray-200 rounded-lg rounded-bl-sm px-4 py-2">
                <div className="flex items-center gap-1">
                  <span className="text-sm text-gray-500">Escribiendo</span>
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"></div>
                    <div
                      className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.1s' }}
                    ></div>
                    <div
                      className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.2s' }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Configuration Section */}
      <div className="bg-white border-t border-gray-200 p-4">
        <div className="mb-4">
          <button
            type="button"
            onClick={() => setShowConfig(!showConfig)}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            <span>{showConfig ? '▲' : '▼'}</span>
            Configuración de generación
          </button>

          {showConfig && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              {/* Temperature */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Temperatura: {temperature}
                </label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0 (Preciso)</span>
                  <span>2 (Creativo)</span>
                </div>
              </div>

              {/* Top-P */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Top-P: {topP !== null ? topP : 'Desactivado'}
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={topP !== null ? topP : 0}
                  onChange={(e) => setTopP(parseFloat(e.target.value) || null)}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  disabled={topK !== null}
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0</span>
                  <span>1</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTopP(topP !== null ? null : 0.9)}
                  className="mt-1 text-xs text-blue-600 hover:text-blue-800"
                >
                  {topP !== null ? 'Desactivar' : 'Activar'}
                </button>
              </div>

              {/* Top-K */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Top-K: {topK !== null ? topK : 'Desactivado'}
                </label>
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="1"
                  value={topK !== null ? topK : 0}
                  onChange={(e) => setTopK(parseInt(e.target.value) || null)}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  disabled={topP !== null}
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0</span>
                  <span>20</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTopK(topK !== null ? null : 10)}
                  className="mt-1 text-xs text-blue-600 hover:text-blue-800"
                >
                  {topK !== null ? 'Desactivar' : 'Activar'}
                </button>
              </div>

              {/* Reasoning Effort */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Esfuerzo de razonamiento
                </label>
                <select
                  value={reasoningEffort}
                  onChange={(e) => setReasoningEffort(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="minimal">Mínimo</option>
                  <option value="low">Bajo</option>
                  <option value="medium">Medio</option>
                  <option value="high">Alto</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Escribe tu mensaje..."
            disabled={chatMutation.isPending}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || chatMutation.isPending}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
          >
            <span>📤</span>
            Enviar
          </button>
        </form>
      </div>
    </div>
  )
}

