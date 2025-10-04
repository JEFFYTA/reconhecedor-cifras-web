# BACKUP COMPLETO - RECONHECEDOR DE CIFRAS PWA

## Informações do Projeto
- **Nome**: Reconhecedor de Cifras PWA
- **Repositório**: reconhecedor-acordes-y2
- **Tecnologias**: Next.js 14, React 18, Tailwind CSS, shadcn/ui
- **Funcionalidade**: Extração, organização e transposição de cifras musicais

## Estrutura do Projeto

### 1. package.json
\`\`\`json
{
  "name": "reconhecedor-cifras-pwa",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@radix-ui/react-slot": "^1.1.0",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "lucide-react": "^0.454.0",
    "next": "14.2.15",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "tailwind-merge": "^2.5.5",
    "tailwindcss-animate": "^1.0.7"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.11",
    "@types/react-dom": "^18.3.1",
    "eslint": "^8.57.1",
    "eslint-config-next": "14.2.15",
    "postcss": "^8.5.0",
    "tailwindcss": "^4.1.9",
    "typescript": "^5.0.2"
  }
}
\`\`\`

### 2. next.config.mjs
\`\`\`javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
\`\`\`

### 3. app/layout.tsx
\`\`\`tsx
import type React from "react"
import type { Metadata } from "next"
import { Inter } from 'next/font/google'
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Reconhecedor de Cifras",
  description: "Ferramenta para reconhecer e transpor cifras musicais",
  generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
\`\`\`

### 4. app/page.tsx (COMPONENTE PRINCIPAL)
\`\`\`tsx
"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function extrairCifrasPorSecao(musica) {
  const blocoRegex = /\[(.*?)\]/g
  const linhas = musica.split("\n")
  const secoes = {}
  let secaoAtual = "SEM SEÇÃO"

  const acordeRegex =
    /(?<![a-zA-Z0-9/])([A-G](#|b)?(?:m7M|m7|m6|m9|m11|m13|m|maj7|maj|min|dim|aug|sus[24]?|add\d?|M7|7M|7)?\d*(?:$$[-#b\d+]+$$)?(?:°)?(?:\/[A-G](#|b)?)?)(?![a-zA-Z0-9])/g

  let buffer = []

  for (let i = 0; i < linhas.length; i++) {
    let linha = linhas[i].trimStart()
    const matchSecao = linha.match(blocoRegex)
    if (matchSecao) {
      if (buffer.length > 0) {
        if (!secoes[secaoAtual]) secoes[secaoAtual] = []
        secoes[secaoAtual].push(...alinharCifras(buffer))
        buffer = []
      }
      secaoAtual = matchSecao[0].replace(/[[\]]/g, "").toUpperCase()
      continue
    }

    linha = linha.replace(/([a-zA-Z0-9)])(?=[A-G](#|b)?)/g, "$1 ")
    const acordes = [...linha.matchAll(acordeRegex)].map((match) => ({
      acorde: match[1],
      index: match.index,
    }))
    if (acordes.length > 0) buffer.push({ linhaOriginal: linha, acordes })
  }

  if (buffer.length > 0) {
    if (!secoes[secaoAtual]) secoes[secaoAtual] = []
    secoes[secaoAtual].push(...alinharCifras(buffer))
  }

  return secoes
}

function alinharCifras(linhas) {
  const espacamento = 4
  const maxAcordes = Math.max(...linhas.map((l) => l.acordes.length))
  const matriz = Array.from({ length: linhas.length }, () => Array(maxAcordes).fill(""))

  linhas.forEach((linha, i) => {
    linha.acordes.forEach((acorde, j) => {
      matriz[i][j] = acorde.acorde
    })
  })

  const resultado = matriz.map(
    (l) =>
      " " +
      l
        .map((c) => c.padEnd(espacamento, " "))
        .join("")
        .trimEnd(),
  )
  return resultado
}

function transporAcorde(acorde, semitons) {
  const notas = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
  return acorde.replace(/([A-G](#|b)?)([^\s/)]+)?/g, (_, nota, alteracao, sufixo = "") => {
    const index = notas.indexOf(nota)
    if (index === -1) return acorde
    const novaNota = notas[(index + semitons + 12) % 12]
    return novaNota + sufixo
  })
}

export default function Home() {
  const [input, setInput] = useState("")
  const [output, setOutput] = useState({})
  const [transposeValue, setTransposeValue] = useState(0)

  useEffect(() => {
    const resultado = extrairCifrasPorSecao(input)
    setOutput(resultado)
  }, [input])

  const transpor = (valor) => {
    const resultado = extrairCifrasPorSecao(input)
    const transposto = Object.fromEntries(
      Object.entries(resultado).map(([secao, linhas]) => [
        secao,
        linhas.map((linha) =>
          linha.replace(
            /([A-G](#|b)?(?:m7M|m7|m6|m9|m11|m13|m|maj7|maj|min|dim|aug|sus[24]?|add\d?|M7|7M|7)?\d*(?:$$[-#b\d+]+$$)?(?:°)?(?:\/[A-G](#|b)?)?)/g,
            (match) => transporAcorde(match, valor),
          ),
        ),
      ]),
    )
    setOutput(transposto)
    setTransposeValue(valor)
  }

  const salvarComoTxt = (texto, nome = "cifras.txt") => {
    const blob = new Blob([texto], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = nome
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground">🎶 Reconhecedor de Cifras</h1>
          <p className="text-muted-foreground">Cole sua música com cifras e letras para organizá-las automaticamente</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Entrada da Música</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Cole aqui a música com cifras e letras..."
              rows={10}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="font-mono text-sm"
            />
          </CardContent>
        </Card>

        {Object.keys(output).length > 0 && (
          <div className="space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-wrap gap-3">
                  <Button onClick={() => transpor(transposeValue + 1)} variant="outline">
                    🔼 Transpor +1
                  </Button>
                  <Button onClick={() => transpor(transposeValue - 1)} variant="outline">
                    🔽 Transpor -1
                  </Button>
                  <Button
                    onClick={() =>
                      salvarComoTxt(
                        Object.entries(output)
                          .map(([secao, linhas]) => `--- ${secao} ---\n${linhas.join("\n")}`)
                          .join("\n\n"),
                      )
                    }
                    variant="default"
                  >
                    💾 Salvar Tudo
                  </Button>
                </div>
              </CardContent>
            </Card>

            {Object.entries(output).map(([secao, linhas], idx) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle className="text-xl">{secao}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={linhas.map((l) => l.trimEnd()).join("\n")}
                    rows={linhas.length + 1}
                    onChange={(e) => {
                      const novoTexto = e.target.value.split("\n")
                      setOutput((prev) => ({ ...prev, [secao]: novoTexto }))
                    }}
                    className="font-mono text-sm"
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
\`\`\`

### 5. app/globals.css
\`\`\`css
@import "tailwindcss";
@import "tw-animate-css";

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
  --chart-1: oklch(0.646 0.222 41.116);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.145 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.145 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.985 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.396 0.141 25.723);
  --destructive-foreground: oklch(0.637 0.237 25.331);
  --border: oklch(0.269 0 0);
  --input: oklch(0.269 0 0);
  --ring: oklch(0.439 0 0);
  --chart-1: oklch(0.488 0.243 264.376);
  --chart-2: oklch(0.696 0.17 162.48);
  --chart-3: oklch(0.769 0.188 70.08);
  --chart-4: oklch(0.627 0.265 303.9);
  --chart-5: oklch(0.645 0.246 16.439);
  --sidebar: oklch(0.205 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(0.269 0 0);
  --sidebar-ring: oklch(0.439 0 0);
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
  }
}
\`\`\`

### 6. tsconfig.json
\`\`\`json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "es6"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
\`\`\`

## Funcionalidades Principais

### 1. Extração de Cifras
- Identifica acordes musicais em texto
- Organiza por seções ([Verso], [Refrão], etc.)
- Alinha acordes automaticamente

### 2. Transposição
- Transpor acordes +1/-1 semitom
- Mantém estrutura e formatação
- Suporte a acordes complexos (m7, maj7, sus4, etc.)

### 3. Interface Moderna
- Design responsivo com Tailwind CSS
- Cards organizados por seção
- Botões intuitivos para controle
- Textarea editável para cada seção

### 4. Exportação
- Salva resultado como arquivo .txt
- Mantém formatação e organização
- Download automático

## Como Restaurar o Projeto

1. **Criar novo projeto Next.js:**
\`\`\`bash
npx create-next-app@latest reconhecedor-cifras --typescript --tailwind --eslint --app
cd reconhecedor-cifras
\`\`\`

2. **Instalar dependências:**
\`\`\`bash
npm install @radix-ui/react-slot class-variance-authority clsx lucide-react tailwind-merge tailwindcss-animate
\`\`\`

3. **Copiar arquivos do backup:**
- Substituir conteúdo dos arquivos pelos códigos acima
- Manter estrutura de pastas: app/, components/ui/

4. **Executar projeto:**
\`\`\`bash
npm run dev
\`\`\`

## Notas Importantes
- Projeto funcional e testado
- Interface moderna com shadcn/ui
- Algoritmo robusto de reconhecimento de cifras
- Suporte a transposição musical
- Exportação de arquivos
- Responsivo para mobile e desktop

---
**Data do Backup:** $(date)
**Versão:** 1.0
**Status:** Funcional e deployado
