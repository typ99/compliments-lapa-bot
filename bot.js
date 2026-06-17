import { Bot, Keyboard } from 'grammy';
import Groq from 'groq-sdk';
import cron from 'node-cron';
import http from 'http';
import 'dotenv/config';

const BOT_TOKEN = process.env.BOT_TOKEN || '';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const CHAT_ID = process.env.CHAT_ID || '';

const bot = new Bot(BOT_TOKEN);
const groq = new Groq({ apiKey: GROQ_API_KEY });

const keyboard = new Keyboard().text('Получить комплимент :)').resized();
const replyWithKeyboard = async (ctx, text) => {
    await ctx.reply(text, { reply_markup: keyboard });
};

const getGroqCompliment = async () => {
    const prompt = "Напиши короткий, тёплый и романтичный комплимент для моей жены. Он должен быть искренним, нежным и не избитым. Ответ должен быть только на русском языке и состоять из одного предложения.";

    try {
        const chatCompletion = await groq.chat.completions.create({
            messages: [
                {
                    role: "user",
                    content: prompt,
                },
            ],
            model: "llama-3.3-70b-versatile",
        });

        return chatCompletion.choices[0]?.message?.content?.trim() || "Ты у меня самая лучшая! ❤️";
    } catch (error) {
        console.error("Ошибка при вызове Groq API:", error);
        return "Ты у меня самая лучшая! ❤️";
    }
};

const sendScheduledCompliment = async () => {
    try {
        const compliment = await getGroqCompliment();
        await bot.api.sendMessage(CHAT_ID, compliment, {
            reply_markup: keyboard,
        });
        console.log(`✅ Отправлен комплимент в ${new Date().toISOString()}`);
    } catch (error) {
        console.error('❌ Ошибка при отправке по расписанию:', error);
    }
}

cron.schedule('0 * * * *', () => {
    console.log('⏰ Запуск cron-задания');
    sendScheduledCompliment();
});

bot.command('start', async (ctx) => await replyWithKeyboard(ctx, 'Привет Лапа! Я тебя очень сильно люблю и хочу, чтобы ты знала об этом каждый день, поэтому данный бот будет помогать мне в этом🫰'));

bot.on("message:text", async (ctx) => {
    if (ctx.message.text === "Получить комплимент :)") {
        await ctx.reply('💭 Думаю над комплиментом для тебя...')
        const compliment = await getGroqCompliment();
        await replyWithKeyboard(ctx, compliment);
    }
});

const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Bot is running!\n');
});

const port = process.env.PORT || 3000;
server.listen(port, () => {
    console.log(`Простой HTTP-сервер запущен на порту ${port}`);
});

bot.start();
