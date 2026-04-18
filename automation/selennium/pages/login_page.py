"""
Page Object Model - Login Page
"""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


class LoginPage:
    URL = "https://webmypham-3.onrender.com/Account/login"

    # Locators
    EMAIL_INPUT    = (By.ID, "email")
    PASSWORD_INPUT = (By.ID, "password")
    SUBMIT_BTN     = (By.CSS_SELECTOR, "button[type='submit']")
    ERROR_ALERT    = (By.CSS_SELECTOR, ".alert-danger")

    def __init__(self, driver):
        self.driver = driver
        self.wait   = WebDriverWait(driver, 5)

    def open(self):
        self.driver.get(self.URL)
        return self

    def enter_email(self, email):
        field = self.wait.until(EC.visibility_of_element_located(self.EMAIL_INPUT))
        field.clear()
        field.send_keys(email)
        return self

    def enter_password(self, password):
        field = self.wait.until(EC.visibility_of_element_located(self.PASSWORD_INPUT))
        field.clear()
        field.send_keys(password)
        return self

    def submit(self):
        self.wait.until(EC.element_to_be_clickable(self.SUBMIT_BTN)).click()
        return self

    def login(self, email, password):
        return self.open().enter_email(email).enter_password(password).submit()

    def get_error_message(self):
        try:
            el = self.wait.until(EC.visibility_of_element_located(self.ERROR_ALERT))
            return el.text.strip()
        except Exception:
            return ""

    def get_current_url(self):
        return self.driver.current_url

    def is_on_login_page(self):
        return "/account/login" in self.driver.current_url.lower()
