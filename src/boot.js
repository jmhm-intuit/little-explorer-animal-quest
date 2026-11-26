window.addEventListener('unhandledrejection', event => { console.error('Unfinished action:',event.reason); if(typeof toast==='function')toast('This action could not be saved. Please try again.'); });
init();
