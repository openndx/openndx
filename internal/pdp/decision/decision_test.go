// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lanka Software Foundation

package decision

import (
	"encoding/json"
	"flag"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

var update = flag.Bool("update", false, "rewrite testdata/decide.golden.json")

// goldenDecision is one row of testdata/decide.golden.json: a case of
// TestDecide and the decision Decide returns for it. The docs site's field
// access explorer, on cmd/pdp/POLICY_MODEL.md's page, shows these decisions.
type goldenDecision struct {
	Case              string   `json:"case"`
	RequiresAllowlist bool     `json:"requiresAllowlist"`
	RequiresConsent   bool     `json:"requiresConsent"`
	Grant             string   `json:"grant"`
	Application       bool     `json:"application"`
	Outcome           Outcome  `json:"outcome"`
	Reason            string   `json:"reason"`
	Obligations       []string `json:"obligations"`
}

func TestDecide(t *testing.T) {
	now := time.Date(2026, 10, 31, 12, 0, 0, 0, time.UTC)
	future := &Grant{ExpiresAt: now.Add(24 * time.Hour)}
	past := &Grant{ExpiresAt: now.Add(-time.Nanosecond)}
	atExpiry := &Grant{ExpiresAt: now}
	bypass := &Grant{ExpiresAt: now.Add(24 * time.Hour), ConsentBypass: true}
	expiredBypass := &Grant{ExpiresAt: now.Add(-time.Nanosecond), ConsentBypass: true}

	allowlist := Field{RequiresAllowlist: true}
	allowlistConsent := Field{RequiresAllowlist: true, RequiresConsent: true}
	consent := Field{RequiresConsent: true}
	public := Field{}

	allow := Decision{Outcome: OutcomeAllow}
	notAllowlisted := Decision{Outcome: OutcomeDeny, Reason: ReasonNotAllowlisted}
	expired := Decision{Outcome: OutcomeExpired, Reason: ReasonGrantExpired}
	consentRequired := Decision{Outcome: OutcomeConsentRequired}
	bypassed := Decision{
		Outcome:     OutcomeAllow,
		Reason:      ReasonConsentBypassed,
		Obligations: []string{ObligationAuditConsentBypassed},
	}
	noApp := Decision{Outcome: OutcomeDeny, Reason: ReasonNoApplication}

	tests := []struct {
		name  string
		field Field
		appID string
		grant *Grant
		want  Decision
	}{
		{"allowlist, no grant", allowlist, "app-1", nil, notAllowlisted},
		{"allowlist, expired grant", allowlist, "app-1", past, expired},
		{"allowlist, grant at its expiry", allowlist, "app-1", atExpiry, allow},
		{"allowlist, grant", allowlist, "app-1", future, allow},
		{"allowlist, bypass grant is plain access", allowlist, "app-1", bypass, allow},
		{"allowlist, expired bypass grant", allowlist, "app-1", expiredBypass, expired},
		{"allowlist, no application", allowlist, "", future, noApp},

		{"allowlist and consent, no grant", allowlistConsent, "app-1", nil, notAllowlisted},
		{"allowlist and consent, expired grant", allowlistConsent, "app-1", past, expired},
		{"allowlist and consent, grant at its expiry", allowlistConsent, "app-1", atExpiry, consentRequired},
		{"allowlist and consent, grant", allowlistConsent, "app-1", future, consentRequired},
		{"allowlist and consent, bypass grant", allowlistConsent, "app-1", bypass, bypassed},
		{"allowlist and consent, expired bypass grant", allowlistConsent, "app-1", expiredBypass, expired},
		{"allowlist and consent, no application", allowlistConsent, "", bypass, noApp},

		{"consent, no grant", consent, "app-1", nil, consentRequired},
		{"consent, expired grant", consent, "app-1", past, consentRequired},
		{"consent, grant at its expiry", consent, "app-1", atExpiry, consentRequired},
		{"consent, grant", consent, "app-1", future, consentRequired},
		{"consent, bypass grant", consent, "app-1", bypass, bypassed},
		{"consent, expired bypass grant", consent, "app-1", expiredBypass, consentRequired},
		{"consent, no application", consent, "", bypass, noApp},

		{"public, no grant", public, "app-1", nil, allow},
		{"public, expired grant", public, "app-1", past, allow},
		{"public, grant at its expiry", public, "app-1", atExpiry, allow},
		{"public, grant", public, "app-1", future, allow},
		{"public, bypass grant is plain access", public, "app-1", bypass, allow},
		{"public, expired bypass grant", public, "app-1", expiredBypass, allow},
		{"public, no application", public, "", nil, noApp},
	}
	grantNames := map[*Grant]string{
		nil:           "none",
		future:        "plain",
		past:          "plain_expired",
		atExpiry:      "plain_at_expiry",
		bypass:        "bypass",
		expiredBypass: "bypass_expired",
	}
	rows := make([]goldenDecision, 0, len(tests))
	for _, tt := range tests {
		got := Decide(tt.field, tt.appID, tt.grant, now)
		t.Run(tt.name, func(t *testing.T) {
			assert.Equal(t, tt.want, got)
		})
		grant, ok := grantNames[tt.grant]
		require.True(t, ok, "%s: give its grant a name in grantNames", tt.name)
		obligations := got.Obligations
		if obligations == nil {
			obligations = []string{}
		}
		rows = append(rows, goldenDecision{
			Case:              tt.name,
			RequiresAllowlist: tt.field.RequiresAllowlist,
			RequiresConsent:   tt.field.RequiresConsent,
			Grant:             grant,
			Application:       tt.appID != "",
			Outcome:           got.Outcome,
			Reason:            got.Reason,
			Obligations:       obligations,
		})
	}
	checkGolden(t, rows)
}

// checkGolden compares the decisions with testdata/decide.golden.json, or
// rewrites the file when the test runs with -update.
func checkGolden(t *testing.T, rows []goldenDecision) {
	t.Helper()
	got, err := json.MarshalIndent(rows, "", "  ")
	require.NoError(t, err)
	got = append(got, '\n')
	path := filepath.Join("testdata", "decide.golden.json")
	if *update {
		require.NoError(t, os.MkdirAll(filepath.Dir(path), 0o755))
		require.NoError(t, os.WriteFile(path, got, 0o644))
		return
	}
	want, err := os.ReadFile(path)
	require.NoError(t, err, "missing golden file; run go test ./internal/pdp/decision -run TestDecide -update")
	require.Equal(t, string(want), string(got), "the decisions changed; run go test ./internal/pdp/decision -run TestDecide -update and review the diff")
}
