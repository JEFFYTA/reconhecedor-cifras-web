import { NextResponse } from "next/server"
import { promises as fs } from "fs"
import path from "path"
import { supabase } from "@/lib/supabase"

function sanitize(input: string | null | undefined): string {
  const base = (input ?? "").toString().trim().toLowerCase()
  const cleaned = base.replace(/[^a-z0-9\-_.\s]/gi, "")
  return cleaned.replace(/\s+/g, "-") || "default"
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url)
    const folder = sanitize(url.searchParams.get("folder") ?? "default")
    const title = sanitize(url.searchParams.get("title") ?? "")
    const ext = (url.searchParams.get("ext") ?? "txt") === "json" ? "json" : "txt"

    if (!title) {
      return NextResponse.json({ error: "Parâmetro 'title' é obrigatório" }, { status: 400 })
    }

    if (supabase) {
      const { data, error } = await supabase
        .from("songs")
        .select("id,title,folder,ext,content")
        .eq("folder", folder)
        .eq("title", title)
        .eq("ext", ext)
        .limit(1)
        .maybeSingle()

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      if (!data) {
        return NextResponse.json({ error: "Não encontrado" }, { status: 404 })
      }
      return NextResponse.json({ ok: true, content: data.content })
    } else {
      const baseDir = path.join(process.cwd(), "data", "musicas", folder)
      const filePath = path.join(baseDir, `${title}.${ext}`)
      const content = await fs.readFile(filePath, "utf8")
      return NextResponse.json({ ok: true, content })
    }
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url)
    const folder = sanitize(url.searchParams.get("folder") ?? "default")
    const title = sanitize(url.searchParams.get("title") ?? "")
    const ext = (url.searchParams.get("ext") ?? "txt") === "json" ? "json" : "txt"

    if (!title) {
      return NextResponse.json({ error: "Parâmetro 'title' é obrigatório" }, { status: 400 })
    }

    if (supabase) {
      const { error } = await supabase
        .from("songs")
        .delete()
        .eq("folder", folder)
        .eq("title", title)
        .eq("ext", ext)

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      return NextResponse.json({ ok: true })
    } else {
      const baseDir = path.join(process.cwd(), "data", "musicas", folder)
      const filePath = path.join(baseDir, `${title}.${ext}`)
      await fs.unlink(filePath)
      return NextResponse.json({ ok: true })
    }
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}