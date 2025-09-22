import { NextResponse } from "next/server";

const API_KEY = "582DC790-8E91-4DC1-AF03-F16093302458";

export async function GET() {
    try {
        const res = await fetch(`https://panel.khfy-store.com/api_v3/cek_stock_akrab?api_key=${API_KEY}`);
        const text = await res.text();
        let data;
        try { data = JSON.parse(text); }
        catch { data = { data: [] }; }
        return NextResponse.json(data.data || []);
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
