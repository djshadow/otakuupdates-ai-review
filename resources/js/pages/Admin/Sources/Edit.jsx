// resources/js/Pages/Admin/Sources/Edit.jsx
import React from 'react';
import { router } from '@inertiajs/react';
import SourceForm from './SourceForm';

export default function Edit({ source, seriesOptions = [], groupOptions = [] }) {
  // unwrap nested rules/fields into the flat initial object the form expects
  const rules  = source?.rules || {};
  const fields = rules.fields_selectors || {};
  const initial = {
    // basic
    name: source?.name || '',
    url: source?.url || '',
    kind: source?.kind || 'html',
    target: source?.target || 'releases',
    content_type: source?.content_type || 'novel',
    interval: source?.interval ?? 20,
    active: !!source?.active,
    backfill: !!source?.backfill,
    rpm: source?.rpm ?? 60,

    // bindings
    series_id: source?.target==='releases' ? (source.series_id || '') : '',
    group_id:  source?.target==='releases' ? (source.group_id  || '') : '',
    auto_approve: !!source?.auto_approve,

    // builder
    builder_mode: rules.builder_mode || 'auto',

    // selectors (releases)
    article_container: fields.container || source?.selector || '',
    link_selector:     fields.link || '',
    title_selector:    fields.title || '',
    date_selector:     fields.date || '',
    author_selector:   fields.author || '',

    // selectors (series)
    description_selector:         fields.description || '',
    associated_names_selector:    fields.associated_names || '',
    image_selector:               fields.image || '',
    type_selector:                fields.type || '',
    language_selector:            fields.language || '',
    authors_selector:             fields.authors || '',
    artists_selector:             fields.artists || '',
    year_selector:                fields.year || '',
    status_in_coo_selector:       fields.status_in_coo || '',
    licensed_selector:            fields.licensed || '',
    completely_translated_selector: fields.completely_translated || '',
    original_publisher_selector:  fields.original_publisher || '',
    english_publisher_selector:   fields.english_publisher || '',
    genres_selector:              fields.genres || '',
    tags_selector:                fields.tags || '',

    // rules text
    rules_include: rules.include || '',
    rules_exclude: rules.exclude || '',
    rules_title_clean: rules.title_clean || '',
    rules_series_from_title: rules.series_from_title || '',
    rules_aliases_text: rules.aliases ? Object.entries(rules.aliases).map(([k,v])=>`${k}=>${v}`).join('\n') : '',

    // paging
    paging_mode: source?.paging_mode || '',
    next_link_selector: source?.next_link_selector || '',
    page_url_template:  source?.page_url_template || '',
    backfill_max_pages: source?.backfill_max_pages ?? 5,

    // NEW knobs
    render_js: !!rules.render_js,
    items_per_run: rules.items_per_run ?? 20,
    pages_per_run: rules.pages_per_run ?? 1,
    progressive_backfill: !!rules.progressive_backfill,
  };

  const handleSubmit = (payload) => {
    router.put(`/admin/sources/${source.id}`, payload, {
      onSuccess: () => router.visit('/admin/sources', { replace: true }),
    });
  };

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">Edit Source</h1>
      </div>
      <SourceForm
        mode="edit"
        initial={initial}
        seriesOptions={seriesOptions}
        groupOptions={groupOptions}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
