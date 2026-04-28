document.addEventListener('DOMContentLoaded', () => {
    const linkForm = document.getElementById('link-form');
    const urlInput = document.getElementById('url-input');
    const linksList = document.getElementById('links-list');
    const loading = document.getElementById('loading');
    
    // Modal Elements
    const editModal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-form');
    const editUrlInput = document.getElementById('edit-url-input');
    const editIdInput = document.getElementById('edit-id');
    const cancelEditBtn = document.getElementById('cancel-edit');
    
    // Base URL
    const baseUrl = window.location.origin;

    // Fetch and render links
    async function fetchLinks() {
        try {
            const response = await fetch('/api/links');
            const links = await response.json();
            renderLinks(links);
        } catch (error) {
            console.error('Error fetching links:', error);
            linksList.innerHTML = `<div class="empty-state">
                <i class="fa-solid fa-triangle-exclamation" style="color: var(--danger)"></i>
                <p>Wystąpił błąd podczas ładowania linków.</p>
            </div>`;
        }
    }

    function renderLinks(links) {
        loading.classList.add('hidden');
        
        if (links.length === 0) {
            linksList.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-link-slash"></i>
                    <p>Nie masz jeszcze żadnych skróconych linków. Stwórz swój pierwszy!</p>
                </div>
            `;
            return;
        }

        linksList.innerHTML = '';
        links.forEach(link => {
            const shortUrl = `${baseUrl}/${link.id}`;
            
            const card = document.createElement('div');
            card.className = 'link-card';
            card.innerHTML = `
                <div class="link-info">
                    <a href="${shortUrl}" target="_blank" class="short-link">
                        ${shortUrl.replace(/^https?:\/\//, '')}
                        <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 0.8rem;"></i>
                    </a>
                    <span class="original-link" title="${link.original_url}">${link.original_url}</span>
                </div>
                <div class="link-actions">
                    <button class="icon-btn copy" data-url="${shortUrl}" title="Kopiuj">
                        <i class="fa-regular fa-copy"></i>
                    </button>
                    <button class="icon-btn edit" data-id="${link.id}" data-url="${link.original_url}" title="Edytuj">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="icon-btn delete" data-id="${link.id}" title="Usuń">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;
            linksList.appendChild(card);
        });

        attachEventListeners();
    }

    function attachEventListeners() {
        // Copy buttons
        document.querySelectorAll('.copy').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const url = e.currentTarget.dataset.url;
                try {
                    await navigator.clipboard.writeText(url);
                    const icon = e.currentTarget.querySelector('i');
                    icon.className = 'fa-solid fa-check';
                    e.currentTarget.style.color = 'var(--success)';
                    setTimeout(() => {
                        icon.className = 'fa-regular fa-copy';
                        e.currentTarget.style.color = '';
                    }, 2000);
                } catch (err) {
                    console.error('Failed to copy', err);
                }
            });
        });

        // Delete buttons
        document.querySelectorAll('.delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.currentTarget.dataset.id;
                if(confirm('Czy na pewno chcesz usunąć ten link?')) {
                    try {
                        const res = await fetch(`/api/links/${id}`, { method: 'DELETE' });
                        if(res.ok) {
                            loading.classList.remove('hidden');
                            linksList.innerHTML = '';
                            linksList.appendChild(loading);
                            fetchLinks();
                        }
                    } catch (error) {
                        console.error('Error deleting link:', error);
                    }
                }
            });
        });

        // Edit buttons
        document.querySelectorAll('.edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.dataset.id;
                const url = e.currentTarget.dataset.url;
                editIdInput.value = id;
                editUrlInput.value = url;
                editModal.classList.add('active');
                editUrlInput.focus();
            });
        });
    }

    // Add new link
    linkForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const url = urlInput.value;
        
        const submitBtn = linkForm.querySelector('button');
        const originalContent = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i>';
        submitBtn.disabled = true;

        try {
            const res = await fetch('/api/links', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });

            if (res.ok) {
                urlInput.value = '';
                linksList.innerHTML = '';
                loading.classList.remove('hidden');
                linksList.appendChild(loading);
                fetchLinks();
            }
        } catch (error) {
            console.error('Error creating link:', error);
        } finally {
            submitBtn.innerHTML = originalContent;
            submitBtn.disabled = false;
        }
    });

    // Edit Modal Logic
    cancelEditBtn.addEventListener('click', () => {
        editModal.classList.remove('active');
    });

    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            editModal.classList.remove('active');
        }
    });

    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = editIdInput.value;
        const url = editUrlInput.value;
        
        const submitBtn = editForm.querySelector('button[type="submit"]');
        const originalContent = submitBtn.textContent;
        submitBtn.textContent = 'Zapisywanie...';
        submitBtn.disabled = true;

        try {
            const res = await fetch(`/api/links/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });

            if (res.ok) {
                editModal.classList.remove('active');
                linksList.innerHTML = '';
                loading.classList.remove('hidden');
                linksList.appendChild(loading);
                fetchLinks();
            }
        } catch (error) {
            console.error('Error updating link:', error);
        } finally {
            submitBtn.textContent = originalContent;
            submitBtn.disabled = false;
        }
    });

    // Initial fetch
    fetchLinks();
});
