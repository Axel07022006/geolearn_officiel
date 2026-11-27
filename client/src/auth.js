import './assets/auth.css';

import {
  reactive,
  readonly,
} from 'vue';

const state = reactive({
  user: null,
  ready: false,
});

export const auth = readonly(state);

export async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      ...options,
    });
  } catch {
    throw Object.assign(
      new Error('NETWORK'),
      { code: 'NETWORK' }
    );
  }

  const data =
    response.status === 204
      ? null
      : await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      state.user = null;
    }

    throw Object.assign(
      new Error(data?.code || 'SERVER_ERROR'),
      data,
      { status: response.status }
    );
  }

  return data;
}

let pending;

export async function loadSession(force = false) {
  if (state.ready && !force) {
    return;
  }

  if (pending) {
    return pending;
  }

  pending = (async () => {
    try {
      const data = await request('/api/auth/me');

      state.user = data.user;
      state.ready = true;
    } catch (error) {
      if (error.status === 401) {
        state.user = null;
        state.ready = true;
      } else {
        throw error;
      }
    } finally {
      pending = null;
    }
  })();

  return pending;
}

export async function authenticate(mode, values) {
  const data = await request(
    `/api/auth/${mode}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(values),
    }
  );

  state.user = data.user;
  state.ready = true;
}

export async function logout() {
  await request('/api/auth/logout', {
    method: 'POST',
  });

  state.user = null;
  state.ready = true;
}