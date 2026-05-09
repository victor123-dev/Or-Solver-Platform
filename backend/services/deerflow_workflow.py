"""
DeerFlow Workflow using our unified AI service

This module implements a simplified workflow that uses our AIModelingService
to generate models directly, rather than using multiple LangChain agents.
"""

from typing import Dict, Any
from services.ai_modeling_service import AIModelingService


class DeerFlowWorkflow:
    """
    Simplified DeerFlow workflow that uses our unified AI service
    """
    
    def __init__(self):
        self.ai_service = AIModelingService()

    async def run(
        self,
        description: str,
        problem_type: str = None
    ) -> Dict[str, Any]:
        """
        Run the complete workflow using our AI service
        
        Args:
            description: Business problem description
            problem_type: Optional problem type (LP/MIP/IP)
            
        Returns:
            Complete modeling result
        """
        
        print("\n" + "="*60)
        print("🚀 DeerFlow Simplified Workflow Started")
        print("="*60 + "\n")
        
        try:
            # Use our AI service directly
            result = await self.ai_service.generate_model_from_text(
                description,
                problem_type
            )
            
            print(f"✅ Model generation completed successfully")
            print(f"   Result type: {type(result)}")
            print(f"   Result keys: {list(result.keys()) if isinstance(result, dict) else 'not dict'}")
            
            return result
            
        except Exception as e:
            print(f"❌ Error in DeerFlow workflow: {e}")
            raise


# Singleton instance
_workflow_instance = None


def get_workflow() -> DeerFlowWorkflow:
    """Get or create workflow instance"""
    global _workflow_instance
    if _workflow_instance is None:
        _workflow_instance = DeerFlowWorkflow()
    return _workflow_instance


async def run_modeling_workflow(
    description: str,
    problem_type: str = None
) -> Dict[str, Any]:
    """
    Convenience function to run the modeling workflow
    
    Args:
        description: Business problem description
        problem_type: Optional problem type
        
    Returns:
        Modeling result
    """
    workflow = get_workflow()
    return await workflow.run(description, problem_type)