from pydantic import BaseModel, Field


class Translation(BaseModel):
    english: str = Field(description="The English word")
    polish: str = Field(description="The Polish translation")


class TranslationOutput(BaseModel):
    translations: list[Translation] = Field(description="List of word translations")

