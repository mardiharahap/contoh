import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const historyFile = path.join(process.cwd(), "data/history.json");
const API_KEY = "582DC790-8E91-4DC1-AF03-F16093302458";

function readHistory() {
    try { return JSON.parse(fs.readFileSync(historyFile, "utf-8")); }
    catch { return []; }
}
function saveHistory(history) {
    fs.writeFileSync(historyFile, JSON.stringify(history, null, 2));
}

export async function POST() {
    let history = readHistory();
    const pending = history.filter(t => t.status === 2);

    for (let trx of pending) {
        try {
            const res = await fetch(`https://panel.khfy-store.com/api_v2/history?api_key=${API_KEY}&refid=${trx.reffid}`);
            const data = await res.json();
            if (data.status === 0 || data.status === 1) {
                trx.status = data.status;
                trx.keterangan = data.keterangan || trx.keterangan;
            }
        } catch (err) {
            trx.keterangan = "Gagal cek status: " + err.message;
        }
    }

    saveHistory(history);
    return NextResponse.json(history);
}
