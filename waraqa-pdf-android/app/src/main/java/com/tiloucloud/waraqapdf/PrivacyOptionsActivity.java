package com.tiloucloud.waraqapdf;

import android.app.Activity;
import android.os.Bundle;

import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/**
 * Opened from the web app's "Privacy & ads" link (waraqapdf://privacy). Shows Google's privacy options
 * form so users can change their GDPR consent, then closes and returns to the app.
 */
public class PrivacyOptionsActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (!getResources().getBoolean(R.bool.ads_enabled)) { finish(); return; }
        try {
            final ConsentInformation consent = UserMessagingPlatform.getConsentInformation(this);
            consent.requestConsentInfoUpdate(this, new ConsentRequestParameters.Builder().build(),
                    () -> {
                        if (isFinishing()) return;
                        if (consent.getPrivacyOptionsRequirementStatus()
                                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
                            UserMessagingPlatform.showPrivacyOptionsForm(this, formError -> finish());
                        } else {
                            finish();
                        }
                    },
                    requestError -> finish());
        } catch (RuntimeException e) {
            finish();
        }
    }
}
