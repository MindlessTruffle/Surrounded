export default {
  fetch(request, env) {
    return env.DEBATE.fetch(request);
  }
};
