import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AlphabetGuidePage } from './pages/AlphabetGuidePage';
import { CollectionDetailPage } from './pages/CollectionDetailPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { HangulPage } from './pages/HangulPage';
import { HomePage } from './pages/HomePage';
import { KanaLessonPage } from './pages/KanaLessonPage';
import { KanaPage } from './pages/KanaPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PracticePage } from './pages/PracticePage';
import { ProgressPage } from './pages/ProgressPage';
import { RegisterPage } from './pages/RegisterPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/collections/:id" element={<CollectionDetailPage />} />
          <Route path="/collections/:id/practice/:mode" element={<PracticePage />} />
          <Route path="/alphabet" element={<AlphabetGuidePage />} />
          <Route path="/kana" element={<KanaPage />} />
          <Route path="/kana/lesson/:lessonId" element={<KanaLessonPage />} />
          <Route path="/kana/review" element={<KanaLessonPage />} />
          <Route path="/hangul" element={<HangulPage />} />
          <Route path="/progress" element={<ProgressPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
