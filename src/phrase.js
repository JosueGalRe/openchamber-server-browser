import { t } from './messages.ts';

// An error the user may read: its message, for the agent and the log, is
// English; `say` puts it in the language of the request that shows it.
export class PhraseError extends Error {
  constructor(key, params) {
    super(t(key, params, 'en'));
    this.key = key;
    this.params = params;
  }

  say(locale) {
    return t(this.key, this.params, locale);
  }
}
