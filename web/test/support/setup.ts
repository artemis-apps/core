import { configure } from '@testing-library/react';

// The first test of a file waits for its lazy route to load and compile: on a busy machine
// that takes more than Testing Library's default second.
configure({ asyncUtilTimeout: 5000 });
