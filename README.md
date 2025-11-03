```markdown
# botcg — Chatbot ferretería (demo)

Resumen
Proyecto base de chatbot para Messenger (Meta). Backend en Node.js + Express. Integración con Messenger via webhook.

Advertencia de seguridad
El repo original contenía un archivo `.env` con tokens expuestos. Borra dicho archivo del historial (o cámbialo de inmediato) y regenera los tokens en Facebook/Meta.

Archivos añadidos/propuestos
- src/controllers/chatbotcontroller.js (mejoras en verificación y robustez)
- .env.example
- .gitignore
- db/schema.sql (esquema y seed)
- src/services/openaiService.js (esqueleto)
- src/services/vectorService.js (esqueleto pinecone)

Instalación (local)
1. Clona el repo.
2. Crea `.env` a partir de `.env.example` y completa valores.
3. Instala dependencias:
   npm install
   npm install openai @pinecone-database/pinecone redis mysql2 sequelize --save
4. Inicializa la base de datos MySQL con `db/schema.sql`.
5. Ejecuta:
   npm run dev

Rotación de secretos
Si tu .env estuvo público, regenera:
- FACEBOOK_PAGE_ACCESS_TOKEN
- FACEBOOK_APP_SECRET
- OPENAI_API_KEY

Siguientes pasos (prioritarios)
1. Integrar el servicio de NLU con OpenAI y mapa de intenciones.
2. Implementar persistencia MySQL (productos, usuarios, orders, interactions).
3. Conectar vector DB (Pinecone / pgvector) y generar embeddings para FAQs/productos.
4. Añadir Redis para manejo de estado / sesiones por usuario.
5. Implementar tests unitarios e integración.
```