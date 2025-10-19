from pathlib import Path
import yaml
from crewai import Agent, Crew, Task, Process
from crews.base.llm import get_llm, DEFAULT_MODEL
from opentelemetry import trace

tracer = trace.get_tracer(__name__)


class TranslationCrew:
    def __init__(self, model: str = DEFAULT_MODEL):
        self.model = model
        config_dir = Path(__file__).parent / "config"
        
        with open(config_dir / "agents.yaml", "r") as f:
            agents_config = yaml.safe_load(f)
        
        with open(config_dir / "tasks.yaml", "r") as f:
            tasks_config = yaml.safe_load(f)
        
        # Initialize agent with selected model
        agent_config = agents_config["translator"]
        self.translator = Agent(
            role=agent_config["role"],
            goal=agent_config["goal"],
            backstory=agent_config["backstory"],
            llm=get_llm(model),
            verbose=True
        )
        
        # Store task config
        self.translate_task_config = tasks_config["translate_words"]
    
    @tracer.start_as_current_span("translation_crew.run")
    def run(self, inputs: dict):
        """
        Run the translation crew.
        
        Args:
            inputs: Dict with 'words' key containing list of English words
        
        Returns:
            Dict with translations
        """
        # Create task
        translate_task = Task(
            description=self.translate_task_config["description"].format(**inputs),
            expected_output=self.translate_task_config["expected_output"],
            agent=self.translator
        )
        
        # Create and run crew
        crew = Crew(
            agents=[self.translator],
            tasks=[translate_task],
            process=Process.sequential,
            verbose=True
        )
        
        result = crew.kickoff()
        return result

