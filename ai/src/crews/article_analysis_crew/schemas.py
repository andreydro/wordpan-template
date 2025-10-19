from pydantic import BaseModel, Field


class WordAnalysis(BaseModel):
    word: str = Field(description="The English word")
    level: str = Field(description="CEFR level (A1, A2, B1, B2, C1, C2)")


class ArticleAnalysisOutput(BaseModel):
    words: list[WordAnalysis] = Field(description="List of unique words with their CEFR levels")

