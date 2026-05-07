import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import ModelInput from "./pages/ModelInput";
import Parameters from "./pages/Parameters";
import SolveSubmit from "./pages/SolveSubmit";
import TaskList from "./pages/TaskList";
import TaskDetail from "./pages/TaskDetail";
import Examples from "./pages/Examples";
import SolverManagement from "./pages/SolverManagement";
import Help from "./pages/Help";

function Router() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/model" component={ModelInput} />
        <Route path="/parameters" component={Parameters} />
        <Route path="/solve" component={SolveSubmit} />
        <Route path="/tasks" component={TaskList} />
        <Route path="/tasks/:id" component={TaskDetail} />
        <Route path="/examples" component={Examples} />
        <Route path="/solvers" component={SolverManagement} />
        <Route path="/help" component={Help} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
