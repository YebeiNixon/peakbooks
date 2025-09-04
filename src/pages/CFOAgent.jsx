import React from 'react';
import PeakAdvisorPage from './PeakAdvisor'; // CFO agent will use the same UI

export default function CFOAgentPage() {
    // Reusing the PeakAdvisorPage component but will be wired to a different agent
    // In a real app, you might pass the agent name as a prop, but for simplicity we create a new file
    // For this demonstration, we will point it to the PeakAdvisor UI and it will be updated later to use the cfo_agent
    // This is a placeholder for the UI for the CFO agent.
    return <PeakAdvisorPage agentName="cfo_agent" title="PeakStrategist" subtitle="Your Virtual CFO" greeting="I am PeakStrategist, your virtual CFO. Ask me to analyze trends, forecast sales, or set new business goals." />;
}