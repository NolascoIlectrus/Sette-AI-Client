# Sette-AI-Client

Frontend for [Sette](../README.md), the personalized AI language-learning platform: a Next.js + Pipecat web app with the Roadmap Builder chat, generated courses and video lessons, a personalized Study Plan, and the Live Studio (real-time voice tutor with silent vocabulary flashcards).

The backend lives in [Sette-AI-Server](https://github.com/NolascoIlectrus/Sette-AI-Server). Run locally:

```bash
cp .env.example .env.local   # NEXT_PUBLIC_PIPECAT_OFFER_URL (default http://localhost:7860/api/offer)
npm install
npm run dev                  # http://localhost:3000
```
