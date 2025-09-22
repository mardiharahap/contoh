import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const historyFile = path.join(process.cwd(), "data/history.json");
const API_KEY = "582DC790-8E91-4DC1-AF03-F16093302458";

function readHistory() {
    try { return JSON.parse(fs.readFileSync(historyFile, "utf-8")); }
    catch { return []; }
}
function saveHistory(history) {
    fs.writeFileSync(historyFile, JSON.stringify(history, null, 2));
}

export async function POST(req) {
    const { produk, tujuan } = await req.json();
    if (!produk || !tujuan)
        return NextResponse.json({ error: "produk & tujuan wajib diisi" }, { status: 400 });

    const reffid = crypto.randomUUID();
    let trx = {
        reffid,
        produk,
        tujuan,
        status: 2, // pending
        keterangan: "Menunggu konfirmasi...",
        waktu: new Date().toISOString(),
    };

    try {
        // Kirim ke API KHFY
        const res = await fetch(`https://panel.khfy-store.com/api_v2/trx?produk=${produk}&tujuan=${tujuan}&reff_id=${reffid}&api_key=${API_KEY}`);
        const data = await res.json();
        trx.status = data.status ?? 2;
        trx.keterangan = data.keterangan || trx.keterangan;
    } catch (err) {
        trx.keterangan = "Gagal transaksi: " + err.message;
    }

    const history = readHistory();
    history.push(trx);
    saveHistory(history);

    return NextResponse.json({ ok: true, trx });
}
