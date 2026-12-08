import json
from langchain_community.document_loaders import TextLoader, DirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import SupabaseVectorStore
from langchain_openai import OpenAIEmbeddings
from supabase.client import create_client

with open('config.json') as f:
    config = json.load(f)
    supabase_url = config["SUPABASE_URL"]
    supabase_service_key = config["SUPABASE_SERVICE_KEY"]
    ai_gateway_api_key = config["AI_GATEWAY_API_KEY"]

chunk_sizes = {
    "summary.txt": 500,
    "the_brothers_karamazov.txt": 2000
}

def ingestTextToSupabase(path: str, chunk_sizes: dict) -> None:
    """
    path: str referencing the directory path storing all the txt files
    chunk_sizes: dict mapping file names to their desired chunk sizes
    """
    loader = DirectoryLoader(path, loader_cls=TextLoader)
    docs = loader.load()

    split_docs = []
    for doc in docs:
        file_name = doc.metadata['source'].split('/')[-1]
        chunk_size = chunk_sizes.get(file_name, 1000)  # Default chunk size is 1000

        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=100,
            length_function=len,
            is_separator_regex=False,
        )

        split_doc = text_splitter.split_documents([doc])
        split_docs.extend(split_doc)

    # Voyage embeddings through Vercel AI Gateway. Model and dimensions must
    # match lib/gateway.ts and the documents_v2.embedding column.
    embeddings = OpenAIEmbeddings(
        model="voyage/voyage-4",
        dimensions=1024,
        api_key=ai_gateway_api_key,
        base_url="https://ai-gateway.vercel.sh/v1",
        check_embedding_ctx_length=False,  # don't tokenize with OpenAI's tokenizer
    )

    supabase_client = create_client(supabase_url, supabase_service_key)

    vector_store = SupabaseVectorStore.from_documents(
        split_docs,
        embedding=embeddings,
        client=supabase_client,
        table_name="documents_v2",
        query_name="match_documents_v2",
        chunk_size=100, # batch size for inserting embeddings into the documents table
    )

if __name__ == '__main__':
    ingestTextToSupabase("../public/texts", chunk_sizes)