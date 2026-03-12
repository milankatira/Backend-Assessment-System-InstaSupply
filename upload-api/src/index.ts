import express from 'express';
import multer from 'multer';
import { parse } from 'csv-parse';
import fs from 'fs';
import { upsertUser } from './db.js';
import { connectProducer, sendDataEvent } from './kafka.js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const upload = multer({ dest: 'uploads/' });

app.use(express.json());

app.post('/upload', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const results: any[] = [];
    const filePath = req.file.path;

    try {
        const parser = fs.createReadStream(filePath).pipe(
            parse({
                columns: true,
                skip_empty_lines: true,
            }),
        );

        for await (const record of parser) {
            // Basic validation
            if (!record.name || !record.email) {
                console.warn('Skipping invalid record:', record);
                continue;
            }

            const age = record.age ? parseInt(record.age) : 0;

            // Persist to DB
            const user = await upsertUser(record.name, record.email, age);
            results.push(user);

            // Publish to Kafka
            await sendDataEvent({
                type: 'USER_UPDATED',
                payload: user,
            });
        }

        // Clean up file
        fs.unlinkSync(filePath);

        res.json({
            message: 'File processed successfully',
            processedCount: results.length,
            data: results,
        });
    } catch (error: any) {
        console.error('Error processing file:', error);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        res.status(500).json({
            error: 'Internal server error',
            details: error.message,
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

const start = async () => {
    try {
        await connectProducer();
        console.log('Connected to Kafka Producer');

        app.listen(port, () => {
            console.log(`Upload API listening at http://localhost:${port}`);
        });
    } catch (error) {
        console.error('Failed to start Upload API:', error);
        process.exit(1);
    }
};

start();
