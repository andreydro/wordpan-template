import os
from pathlib import Path
import yaml
from crewai import Agent, Crew, Task, Process
from crews.base.llm import get_llm, DEFAULT_MODEL
from opentelemetry import trace

tracer = trace.get_tracer(__name__)


class ArticleAnalysisCrew:
    def __init__(self, model: str = DEFAULT_MODEL):
        self.model = model
        config_dir = Path(__file__).parent / "config"
        
        with open(config_dir / "agents.yaml", "r") as f:
            agents_config = yaml.safe_load(f)
        
        with open(config_dir / "tasks.yaml", "r") as f:
            tasks_config = yaml.safe_load(f)
        
        # Initialize agent with selected model
        agent_config = agents_config["article_analyzer"]
        self.article_analyzer = Agent(
            role=agent_config["role"],
            goal=agent_config["goal"],
            backstory=agent_config["backstory"],
            llm=get_llm(model),
            verbose=True
        )
        
        # Store task config
        self.analyze_task_config = tasks_config["analyze_article"]
    
    @tracer.start_as_current_span("article_analysis_crew.run")
    def run(self, inputs: dict):
        """
        Run the article analysis crew.
        
        Args:
            inputs: Dict with 'article_content' key containing the article text
        
        Returns:
            Dict with analyzed words and their CEFR levels
        """
        # Create task
        analyze_task = Task(
            description=self.analyze_task_config["description"].format(**inputs),
            expected_output=self.analyze_task_config["expected_output"],
            agent=self.article_analyzer
        )
        
        # Create and run crew
        crew = Crew(
            agents=[self.article_analyzer],
            tasks=[analyze_task],
            process=Process.sequential,
            verbose=True
        )
        
        result = crew.kickoff()
        return result

