import fetch from 'node-fetch';

export default async function handler(req, res) {
    // सिर्फ POST रिक्वेस्ट को स्वीकार करें
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }
    
    // Vercel Environment Variables से API टोकन लें
    const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN;
    if (!REPLICATE_API_TOKEN) {
        return res.status(500).json({ error: 'API token is not configured on the server.' });
    }

    // फ्रंटएंड से भेजे गए डेटा को लें
    const { text, language, audioDataUrl } = req.body;

    try {
        // Replicate पर जॉब शुरू करें
        const startResponse = await fetch('https://api.replicate.com/v1/predictions', {
            method: 'POST',
            headers: {
                'Authorization': `Token ${REPLICATE_API_TOKEN}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                // Coqui XTTS v2 मॉडल का सही वर्जन
                version: "3495203c3b06c8889a721342a781033230a1334c2a412cb591a6202479e0a6d5",
                input: {
                    text: text,
                    speaker_wav: audioDataUrl,
                    language: language,
                },
            }),
        });

        const startData = await startResponse.json();
        if (startResponse.status !== 201) {
            return res.status(500).json({ error: startData.detail || "Failed to start job on Replicate." });
        }
        
        // Vercel को तुरंत जवाब भेजें जिसमें जॉब की ID (यानी prediction object) हो
        // ताकि Vercel का सर्वर टाइमआउट न हो
        res.status(200).json({ jobId: startData.id });

    } catch (error) {
        // अगर कोई और सर्वर एरर आता है, तो उसे भेजें
        res.status(500).json({ error: `Server error: ${error.message}` });
    }
}
