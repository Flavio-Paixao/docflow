# DocFlow — Intelligent Document Processing

Sistema serverless de processamento inteligente de documentos com AWS Textract, DynamoDB e OpenSearch.

## Arquitetura
## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React + TypeScript + Framer Motion |
| Backend | AWS Lambda + TypeScript |
| IA | AWS Textract |
| Banco | Amazon DynamoDB |
| Busca | Amazon OpenSearch |
| API | Amazon API Gateway |
| Storage | Amazon S3 |
| IaC | Terraform |

## Como executar

```bash
# 1. Instala dependências das Lambdas
cd functions/process-document && npm install
cd ../search-documents && npm install

# 2. Build das Lambdas
cd functions/process-document && npm run build
cd ../search-documents && npm run build

# 3. Zipa para o Terraform
cd functions/process-document/dist && zip handler.zip handler.js
cd ../../search-documents/dist && zip handler.zip handler.js

# 4. Deploy infraestrutura
cd infrastructure
terraform init
terraform apply

# 5. Configura e roda o frontend
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Autor

Flávio da Paixão Nunes — github.com/Flavio-Paixao
