import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

export async function searchProductsHybrid(req, res, next) {
    try {
        console.log("///////////////////////")
        console.log((new Date).toISOString())
        console.log("///////////////////////")
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        const mistralApiKey = process.env.MISTRAL_AI_API_KEY;

        const { query_text, match_count = 10, filters = {} } = req.body

        console.log({ query_text, match_count, filters })

        if (!query_text || typeof query_text !== 'string') next(`Please provide a valid query text`);

        console.log({ mistralApiKey })

        // Generate embedding from Mistral API
        const embeddingResponse = await fetch('https://api.mistral.ai/v1/embeddings', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${mistralApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'mistral-embed',
                input: query_text,
            }),
        });

        console.log("embeddingResponse", embeddingResponse)

        if (!embeddingResponse.ok) {
            const errText = await embeddingResponse.text();
            return next(`Failed to fetch embedding: ${errText}`);
        }

        const embeddingData = await embeddingResponse.json();
        const embedding = embeddingData.data[0].embedding;

        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
        // Call hybrid search
        const { data: documents, error } = await supabase.rpc('search_products_hybrid_v', {
            query_text,
            query_embedding: embedding,
            match_count,
            filters,
        });

        if (error) {
            return next(`Supabase hybrid search failed: ${JSON.stringify(error)}`);
        }

        res.send(documents || []);
    } catch (error) {
        error.message = 'Error in searchProductsHybrid:' + error;
        return next(error);
    }
}
