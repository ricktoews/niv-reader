import React from 'react';
import { Route } from 'react-router-dom';
import Main from './Main';

export default function App() {
  return <Route path="/:book?/:chapter?" component={Main} />;
}
