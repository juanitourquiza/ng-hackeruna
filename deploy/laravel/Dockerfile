# PHP para las API Laravel (prislash y veridata). Caddy, en el host, sirve los archivos.
FROM php:8.4-fpm
COPY --from=mlocati/php-extension-installer:2 /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql gd intl zip bcmath gmp exif pcntl opcache \
	&& mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY php.ini "$PHP_INI_DIR/conf.d/zz-sitios.ini"
COPY pool.conf /usr/local/etc/php-fpm.d/zz-sitios.conf
