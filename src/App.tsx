import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AssumptionsScreen } from './assumptions/AssumptionsScreen';
import { CompareScreen } from './compare/CompareScreen';
import { DetectionDetailScreen } from './detail/DetectionDetailScreen';
import { UiStateProvider } from './lib/uiState';
import { MapScreen } from './map/MapScreen';
import { LimitationsScreen } from './ui/LimitationsScreen';

export function App() {
  return (
    <UiStateProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MapScreen />} />
          <Route path="/detection/:id" element={<DetectionDetailScreen />} />
          <Route path="/compare" element={<CompareScreen />} />
          <Route path="/assumptions" element={<AssumptionsScreen />} />
          <Route path="/limitations" element={<LimitationsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </UiStateProvider>
  );
}

export default App;
